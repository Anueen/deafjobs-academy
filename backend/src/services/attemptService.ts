import type { Env } from "../types/env";

import {
  getDocument,
  queryDocuments,
  commitAtomicWrites,
  FirestoreError,
  type FirestoreFields,
} from "./firestoreAdmin";

import { decodeFirestoreDocument, type FirestoreDocument } from "../utils/firestoreDecoder";

import { assessmentSchema } from "../validators/assessmentSchema";
import { submitAttempt } from "./attemptSubmissionService";
import { generateAttemptQuestions } from "./attemptQuestionService";

import {
  AttemptValidationError,
  createAttemptCounterId,
  calculateAttemptExpiry,
  isAttemptExpired,
} from "../utils/attemptUtils";

type DecodedDocument = Record<string, unknown> & { id: string };

// ==========================================
// OPTIONAL DOCUMENT
// ==========================================

async function getOptionalDocument(
  env: Env["Bindings"],
  collection: string,
  id: string,
): Promise<FirestoreDocument | null> {
  try {
    return await getDocument<FirestoreDocument>(env, collection, id);
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      return null;
    }

    throw error;
  }
}

// ==========================================
// VERIFY STUDENT ACCESS
// ==========================================

async function verifyAssessmentAccess(
  env: Env["Bindings"],
  assessmentId: string,
  studentUid: string,
) {
  const document = await getOptionalDocument(env, "assessments", assessmentId);

  if (!document) {
    throw new AttemptValidationError("Assessment not found.", 404);
  }

  const assessment = decodeFirestoreDocument(document);

  if (typeof assessment.publicationId !== "string" || assessment.status !== "published") {
    throw new AttemptValidationError("Assessment is not available.", 404);
  }

  const publicationId = assessment.publicationId;

  const audienceDocument = await getOptionalDocument(
    env,
    "assessmentAudiences",
    `${publicationId}_${studentUid}`,
  );

  if (!audienceDocument) {
    throw new AttemptValidationError("Assessment not found.", 404);
  }

  const audience = decodeFirestoreDocument(audienceDocument);

  if (
    audience.studentUid !== studentUid ||
    audience.assessmentId !== assessmentId ||
    audience.publicationId !== publicationId
  ) {
    throw new AttemptValidationError("Assessment not found.", 404);
  }

  return {
    document,
    assessment,
    publicationId,
  };
}

// ==========================================
// VALIDATE STORED ASSESSMENT
// ==========================================

function parseAssessment(assessment: DecodedDocument) {
  const parsed = assessmentSchema.safeParse({
    type: assessment.type,

    title: assessment.title,

    description: assessment.description,

    instructions: assessment.instructions,

    levelId: assessment.levelId,

    audience: assessment.audience,

    submissionMode: assessment.submissionMode,

    questionMode: assessment.questionMode,

    questionIds: assessment.questionIds,

    randomRules: assessment.randomRules,

    totalMarks: assessment.totalMarks,

    passingMarks: assessment.passingMarks,

    startAt: assessment.startAt,

    endAt: assessment.endAt,

    settings: assessment.settings,
  });

  if (!parsed.success) {
    throw new AttemptValidationError("Invalid assessment configuration.", 409);
  }

  return parsed.data;
}

// ==========================================
// GET ATTEMPT DETAILS
// ==========================================

export async function getAttemptById(env: Env["Bindings"], attemptId: string, studentUid: string) {
  const document = await getOptionalDocument(env, "assessmentAttempts", attemptId);

  if (!document) {
    throw new AttemptValidationError("Attempt not found.", 404);
  }

  const attempt = decodeFirestoreDocument(document);

  if (attempt.studentUid !== studentUid) {
    throw new AttemptValidationError("Attempt not found.", 404);
  }

  if (["submitted", "auto_submitted", "graded"].includes(String(attempt.status))) {
    return {
      id: attempt.id,
      assessmentId: attempt.assessmentId,
      status: attempt.status,
      attemptNumber: attempt.attemptNumber,
      questionCount: attempt.questionCount,
      answeredCount: attempt.answeredCount,
      totalMarks: attempt.totalMarks,
      submittedAt: attempt.submittedAt,
      version: attempt.version,
      questions: [],
      responses: [],
    };
  }

  if (attempt.status !== "in_progress") {
    throw new AttemptValidationError("Invalid attempt status.", 409);
  }

  const assessmentDocument = await getOptionalDocument(
    env,
    "assessments",
    String(attempt.assessmentId),
  );

  if (!assessmentDocument) {
    throw new AttemptValidationError("Assessment not found.", 404);
  }

  const currentAssessment = decodeFirestoreDocument(assessmentDocument);

  if (currentAssessment.publicationId !== attempt.publicationId) {
    throw new AttemptValidationError("Invalid assessment publication.", 409);
  }

  if (
    isAttemptExpired(String(attempt.expiresAt)) ||
    currentAssessment.status === "closed" ||
    currentAssessment.status === "archived"
  ) {
    const result = await submitAttempt(env, attemptId, studentUid);

    return {
      id: attempt.id,
      assessmentId: attempt.assessmentId,
      status: result.status,
      attemptNumber: attempt.attemptNumber,
      questionCount: attempt.questionCount,
      answeredCount: attempt.answeredCount,
      totalMarks: attempt.totalMarks,
      submittedAt: result.submittedAt,
      version: attempt.version,
      questions: [],
      responses: [],
    };
  }

  const { assessment, publicationId } = await verifyAssessmentAccess(
    env,
    String(attempt.assessmentId),
    studentUid,
  );

  if (attempt.publicationId !== publicationId) {
    throw new AttemptValidationError("Invalid assessment publication.", 409);
  }

  if (isAttemptExpired(String(attempt.expiresAt))) {
    throw new AttemptValidationError("Attempt deadline has passed.", 409);
  }

  const questionDocuments = await queryDocuments<FirestoreDocument>(env, {
    from: [
      {
        collectionId: "assessmentAttemptQuestions",
      },
    ],

    where: {
      fieldFilter: {
        field: {
          fieldPath: "attemptId",
        },

        op: "EQUAL",

        value: {
          stringValue: attemptId,
        },
      },
    },

    limit: 101,
  });

  const questions = questionDocuments
    .map(decodeFirestoreDocument)
    .filter(
      (question) =>
        question.attemptId === attemptId &&
        question.publicationId === publicationId &&
        question.assessmentId === attempt.assessmentId,
    )
    .sort((first, second) => Number(first.position) - Number(second.position));

  if (questions.length > 100 || questions.length !== attempt.questionCount) {
    throw new AttemptValidationError("Attempt questions are incomplete.", 409);
  }
  const responseDocuments = await queryDocuments<FirestoreDocument>(env, {
    from: [
      {
        collectionId: "assessmentAttemptResponses",
      },
    ],

    where: {
      fieldFilter: {
        field: {
          fieldPath: "attemptId",
        },

        op: "EQUAL",

        value: {
          stringValue: attemptId,
        },
      },
    },

    limit: 101,
  });

  const questionIds = new Set(questions.map((question) => question.questionId));

  const responses = responseDocuments
    .map(decodeFirestoreDocument)
    .filter(
      (response) =>
        response.studentUid === studentUid &&
        response.attemptId === attemptId &&
        questionIds.has(response.questionId),
    )
    .map((response) => ({
      questionId: response.questionId,

      response: response.response,

      revision: response.revision,
    }));
  return {
    id: attempt.id,

    assessmentId: attempt.assessmentId,

    title: assessment.title,

    instructions: assessment.instructions ?? "",

    type: attempt.assessmentType,

    antiCheating: parseAssessment(assessment).settings.antiCheating,

    status: attempt.status,

    attemptNumber: attempt.attemptNumber,

    questionCount: attempt.questionCount,

    totalMarks: attempt.totalMarks,

    answeredCount: attempt.answeredCount,

    startedAt: attempt.startedAt,

    expiresAt: attempt.expiresAt,

    durationMinutes: attempt.durationMinutes,

    version: attempt.version,

    responses,

    questions: questions.map((question) => ({
      id: question.questionId,

      position: question.position,

      marks: question.marks,

      content: question.content,
    })),
  };
}

// ==========================================
// START OR RESUME ATTEMPT
// ==========================================

export async function startAttempt(env: Env["Bindings"], assessmentId: string, studentUid: string) {
  const { document, assessment, publicationId } = await verifyAssessmentAccess(
    env,
    assessmentId,
    studentUid,
  );

  const config = parseAssessment(assessment);

  if (config.submissionMode !== "online") {
    throw new AttemptValidationError("This assessment requires photo submission.", 400);
  }

  const now = new Date();

  if (now.getTime() < Date.parse(config.startAt) || now.getTime() >= Date.parse(config.endAt)) {
    throw new AttemptValidationError("Assessment is outside its available schedule.", 409);
  }

  const counterId = await createAttemptCounterId(assessmentId, publicationId, studentUid);

  const counterDocument = await getOptionalDocument(env, "assessmentAttemptCounters", counterId);

  const counter = counterDocument ? decodeFirestoreDocument(counterDocument) : null;

  if (
    counter &&
    (counter.studentUid !== studentUid ||
      counter.assessmentId !== assessmentId ||
      counter.publicationId !== publicationId)
  ) {
    throw new AttemptValidationError("Invalid attempt counter.", 409);
  }

  // Resume an existing attempt.

  if (typeof counter?.activeAttemptId === "string") {
    const activeDocument = await getOptionalDocument(
      env,
      "assessmentAttempts",
      counter.activeAttemptId,
    );

    if (!activeDocument) {
      throw new AttemptValidationError("Active attempt not found.", 409);
    }

    const activeAttempt = decodeFirestoreDocument(activeDocument);

    if (
      activeAttempt.studentUid !== studentUid ||
      activeAttempt.assessmentId !== assessmentId ||
      activeAttempt.publicationId !== publicationId
    ) {
      throw new AttemptValidationError("Invalid active attempt.", 409);
    }

    if (isAttemptExpired(String(activeAttempt.expiresAt))) {
      await submitAttempt(env, counter.activeAttemptId, studentUid);

      throw new AttemptValidationError(
        "Previous attempt has expired and was submitted. Click Start again if you have attempts remaining.",
        409,
      );
    }

    return {
      resumed: true,

      attempt: await getAttemptById(env, counter.activeAttemptId, studentUid),
    };
  }

  const attemptsStarted = Number(counter?.attemptsStarted ?? 0);

  if (!Number.isInteger(attemptsStarted) || attemptsStarted < 0) {
    throw new AttemptValidationError("Invalid attempt count.", 409);
  }

  if (attemptsStarted >= config.settings.maxAttempts) {
    throw new AttemptValidationError("Maximum attempts reached.", 409);
  }

  // Generate questions only for a new attempt.

  const questions = await generateAttemptQuestions(env, assessmentId, publicationId, config);

  const attemptId = crypto.randomUUID();

  const attemptNumber = attemptsStarted + 1;

  const startedAt = new Date();

  const expiresAt = calculateAttemptExpiry(
    startedAt,
    config.endAt,
    config.settings.durationMinutes,
  );

  const attemptData: FirestoreFields = {
    assessmentId,

    publicationId,

    studentUid,

    assessmentType: config.type,

    attemptNumber,

    status: "in_progress",

    questionCount: questions.length,

    totalMarks: config.totalMarks,

    passingMarks: config.passingMarks,

    answeredCount: 0,

    durationMinutes: config.settings.durationMinutes,

    startedAt,

    expiresAt,

    submittedAt: null,

    gradedAt: null,

    createdAt: startedAt,

    updatedAt: startedAt,

    version: 1,
  };

  const counterData: FirestoreFields = {
    assessmentId,

    publicationId,

    studentUid,

    attemptsStarted: attemptNumber,

    activeAttemptId: attemptId,

    createdAt: counter ? new Date(String(counter.createdAt)) : startedAt,

    updatedAt: startedAt,
  };

  if (!document.updateTime || (counterDocument && !counterDocument.updateTime)) {
    throw new AttemptValidationError("Missing database revision.", 409);
  }

  // Preserve assessment fields and their types.
  // The precondition prevents starting against a
  // concurrently closed or changed assessment.

  const { id: _assessmentId, ...assessmentFields } = assessment;

  const assessmentData = assessmentFields as FirestoreFields;

  for (const [key, value] of Object.entries(document.fields)) {
    if (typeof value.timestampValue === "string") {
      assessmentData[key] = new Date(value.timestampValue);
    }
  }

  try {
    await commitAtomicWrites(env, [
      {
        collection: "assessments",

        id: assessmentId,

        data: assessmentData,

        updateTime: document.updateTime,
      },

      {
        collection: "assessmentAttempts",

        id: attemptId,

        data: attemptData,
      },

      {
        collection: "assessmentAttemptCounters",

        id: counterId,

        data: counterData,

        updateTime: counterDocument?.updateTime,
      },

      ...questions.map((question) => ({
        collection: "assessmentAttemptQuestions",

        id: `${attemptId}_${question.questionId}`,

        data: {
          attemptId,

          assessmentId,

          publicationId,

          questionId: question.questionId,

          questionVersion: question.questionVersion,

          position: question.position,

          marks: question.marks,

          content: question.content,

          createdAt: startedAt,
        },
      })),
    ]);
  } catch (error) {
    if (error instanceof FirestoreError && [400, 409, 412].includes(error.status)) {
      const latestCounterDocument = await getOptionalDocument(
        env,
        "assessmentAttemptCounters",
        counterId,
      );

      if (latestCounterDocument) {
        const latestCounter = decodeFirestoreDocument(latestCounterDocument);

        if (typeof latestCounter.activeAttemptId === "string") {
          return {
            resumed: true,

            attempt: await getAttemptById(env, latestCounter.activeAttemptId, studentUid),
          };
        }
      }

      throw new AttemptValidationError("Unable to start attempt. Refresh and try again.", 409);
    }

    throw error;
  }

  return {
    resumed: false,

    attempt: await getAttemptById(env, attemptId, studentUid),
  };
}
