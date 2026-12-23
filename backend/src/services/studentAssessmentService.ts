import type { Env } from "../types/env";

import { getDocument, queryDocuments, batchGetDocuments, FirestoreError } from "./firestoreAdmin";

import { createAttemptCounterId } from "../utils/attemptUtils";

import { decodeFirestoreDocument, type FirestoreDocument } from "../utils/firestoreDecoder";

export class StudentAssessmentError extends Error {
  constructor(
    message: string,
    public status: 400 | 403 | 404 | 409 = 403,
  ) {
    super(message);
    this.name = "StudentAssessmentError";
  }
}

export type StudentAvailability = "upcoming" | "available" | "expired" | "closed";
export type StudentCompletionStatus =
  | "not_started"
  | "in_progress"
  | "completed"
  | "awaiting_submission"
  | "missed";

export type StudentResultStatus =
  | "not_submitted"
  | "pending_grading"
  | "manual_review"
  | "awaiting_publication"
  | "published";

type StudentProgress = {
  completionStatus: StudentCompletionStatus;
  resultStatus: StudentResultStatus;

  attemptsUsed: number;
  attemptsRemaining: number;
  submittedAttempts: number;

  activeAttemptId: string | null;
  latestSubmissionId: string | null;
  latestPublishedResultId: string | null;

  canStart: boolean;
  canResume: boolean;
  canViewResult: boolean;
};

type DecodedDocument = Record<string, unknown> & { id: string };

// ==========================================
// ASSESSMENT AVAILABILITY
// ==========================================

function getAvailability(assessment: DecodedDocument): StudentAvailability {
  if (assessment.status !== "published") {
    return "closed";
  }

  const now = Date.now();

  const startAt = Date.parse(String(assessment.startAt));

  const endAt = Date.parse(String(assessment.endAt));

  if (!Number.isFinite(startAt) || !Number.isFinite(endAt) || endAt <= startAt) {
    return "closed";
  }

  if (now < startAt) {
    return "upcoming";
  }

  if (now >= endAt) {
    return "expired";
  }

  return "available";
}

async function getStudentProgress(
  env: Env["Bindings"],
  studentUid: string,
  assessments: DecodedDocument[],
): Promise<Map<string, StudentProgress>> {
  const progressMap = new Map<string, StudentProgress>();

  if (!assessments.length) {
    return progressMap;
  }

  // Generate the existing deterministic counter IDs.

  const counterIds = await Promise.all(
    assessments.map((assessment) =>
      createAttemptCounterId(assessment.id, String(assessment.publicationId), studentUid),
    ),
  );

  // Load attempt counters and student submissions.

  const [counterDocuments, submissionDocuments] = await Promise.all([
    batchGetDocuments<FirestoreDocument>(env, "assessmentAttemptCounters", counterIds),

    queryDocuments<FirestoreDocument>(env, {
      from: [
        {
          collectionId: "submissions",
        },
      ],

      where: {
        fieldFilter: {
          field: {
            fieldPath: "studentUid",
          },

          op: "EQUAL",

          value: {
            stringValue: studentUid,
          },
        },
      },
    }),
  ]);

  const counters = counterDocuments
    .map(decodeFirestoreDocument)
    .filter((counter) => counter.studentUid === studentUid);

  const submissions = submissionDocuments
    .map(decodeFirestoreDocument)
    .filter((submission) => submission.studentUid === studentUid);

  // Load unfinished attempts.

  const activeAttemptIds = [
    ...new Set(
      counters
        .map((counter) => counter.activeAttemptId)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  ];

  const attemptDocuments = activeAttemptIds.length
    ? await batchGetDocuments<FirestoreDocument>(env, "assessmentAttempts", activeAttemptIds)
    : [];

  const activeAttempts = attemptDocuments
    .map(decodeFirestoreDocument)
    .filter((attempt) => attempt.studentUid === studentUid);

  // Calculate progress separately for every assessment.

  for (const assessment of assessments) {
    const settings = (assessment.settings ?? {}) as Record<string, unknown>;

    const maxAttempts = Math.max(1, Number(settings.maxAttempts ?? 1));

    const availability = getAvailability(assessment);

    const counter = counters.find(
      (item) =>
        item.assessmentId === assessment.id && item.publicationId === assessment.publicationId,
    );

    const assessmentSubmissions = submissions
      .filter(
        (submission) =>
          submission.assessmentId === assessment.id &&
          submission.publicationId === assessment.publicationId &&
          ["submitted", "auto_submitted"].includes(String(submission.submissionStatus)),
      )
      .sort(
        (first, second) => Number(second.attemptNumber ?? 0) - Number(first.attemptNumber ?? 0),
      );

    const latestSubmission = assessmentSubmissions[0] ?? null;

    const latestPublishedResult =
      assessmentSubmissions.find((submission) => submission.resultStatus === "published") ?? null;

    const submittedAttempts = assessmentSubmissions.length;

    const attemptsUsed = Math.max(
      Number(counter?.attemptsStarted ?? 0),
      ...assessmentSubmissions.map((submission) => Number(submission.attemptNumber ?? 0)),
      0,
    );

    const attemptsRemaining = Math.max(0, maxAttempts - attemptsUsed);

    const activeAttempt = activeAttempts.find(
      (attempt) =>
        attempt.id === counter?.activeAttemptId &&
        attempt.assessmentId === assessment.id &&
        attempt.publicationId === assessment.publicationId &&
        attempt.status === "in_progress",
    );

    const hasActiveAttempt = Boolean(activeAttempt);

    const expiresAt = Date.parse(String(activeAttempt?.expiresAt ?? ""));

    const canResume =
      hasActiveAttempt &&
      availability === "available" &&
      Number.isFinite(expiresAt) &&
      Date.now() < expiresAt;

    const canStart =
      availability === "available" && !counter?.activeAttemptId && attemptsRemaining > 0;

    // Completion status.

    let completionStatus: StudentCompletionStatus = "not_started";

    if (hasActiveAttempt) {
      completionStatus = canResume ? "in_progress" : "awaiting_submission";
    } else if (submittedAttempts > 0) {
      completionStatus = "completed";
    } else if (counter?.activeAttemptId) {
      completionStatus = "awaiting_submission";
    } else if (availability === "expired" || availability === "closed") {
      completionStatus = "missed";
    }

    // Latest submission result status.

    let resultStatus: StudentResultStatus = "not_submitted";

    if (latestSubmission) {
      if (latestSubmission.resultStatus === "published") {
        resultStatus = "published";
      } else if (latestSubmission.gradingStatus === "graded") {
        resultStatus = "awaiting_publication";
      } else if (latestSubmission.gradingStatus === "manual_review") {
        resultStatus = "manual_review";
      } else {
        resultStatus = "pending_grading";
      }
    }

    progressMap.set(assessment.id, {
      completionStatus,
      resultStatus,

      attemptsUsed,
      attemptsRemaining,
      submittedAttempts,

      activeAttemptId:
        activeAttempt?.id ??
        (typeof counter?.activeAttemptId === "string" ? counter.activeAttemptId : null),

      latestSubmissionId: latestSubmission?.id ?? null,

      latestPublishedResultId: latestPublishedResult?.id ?? null,

      canStart,
      canResume,

      canViewResult: Boolean(latestPublishedResult),
    });
  }

  return progressMap;
}

// ==========================================
// SAFE STUDENT RESPONSE
// ==========================================

function prepareStudentAssessment(assessment: DecodedDocument, progress: StudentProgress) {
  const settings = (assessment.settings ?? {}) as Record<string, unknown>;

  return {
    id: assessment.id,

    type: assessment.type,

    title: assessment.title,

    description: assessment.description ?? "",

    instructions: assessment.instructions ?? "",

    levelId: assessment.levelId,

    status: assessment.status,

    availability: getAvailability(assessment),
    ...progress,
    submissionMode: assessment.submissionMode,

    questionMode: assessment.questionMode,

    questionCount: assessment.questionCount ?? 0,

    totalMarks: assessment.totalMarks,

    passingMarks: assessment.passingMarks,

    startAt: assessment.startAt,

    endAt: assessment.endAt,

    settings: {
      durationMinutes: settings.durationMinutes ?? null,

      maxAttempts: settings.maxAttempts ?? 1,

      instantFeedback: settings.instantFeedback === true,

      antiCheating: settings.antiCheating === true,
    },
  };
}

// ==========================================
// STUDENT AUDIENCE RECORDS
// ==========================================

async function getStudentAudienceRecords(env: Env["Bindings"], studentUid: string) {
  const documents = await queryDocuments<FirestoreDocument>(env, {
    from: [
      {
        collectionId: "assessmentAudiences",
      },
    ],

    where: {
      fieldFilter: {
        field: {
          fieldPath: "studentUid",
        },

        op: "EQUAL",

        value: {
          stringValue: studentUid,
        },
      },
    },

    limit: 101,
  });

  if (documents.length > 100) {
    throw new StudentAssessmentError(
      "Assessment history exceeds the current dashboard limit.",
      409,
    );
  }

  return documents.map(decodeFirestoreDocument);
}

// ==========================================
// BATCH READ ASSESSMENTS
// ==========================================

async function getAssignedAssessmentDocuments(env: Env["Bindings"], assessmentIds: string[]) {
  const uniqueIds = [...new Set(assessmentIds)];

  const documents: FirestoreDocument[] = [];

  // Firestore IN query groups of 30 IDs.

  for (let index = 0; index < uniqueIds.length; index += 30) {
    const group = uniqueIds.slice(index, index + 30);

    const result = await queryDocuments<FirestoreDocument>(env, {
      from: [
        {
          collectionId: "assessments",
        },
      ],

      where: {
        fieldFilter: {
          field: {
            fieldPath: "__name__",
          },

          op: "IN",

          value: {
            arrayValue: {
              values: group.map((id) => ({
                referenceValue:
                  `projects/${env.FIREBASE_PROJECT_ID}` +
                  `/databases/(default)/documents/assessments/${id}`,
              })),
            },
          },
        },
      },
    });

    documents.push(...result);
  }

  return documents.map(decodeFirestoreDocument);
}

// ==========================================
// GET STUDENT ASSESSMENTS
// ==========================================

export async function getStudentAssessments(env: Env["Bindings"], studentUid: string) {
  const audiences = await getStudentAudienceRecords(env, studentUid);

  const validAudiences = audiences.filter(
    (audience) =>
      audience.studentUid === studentUid &&
      typeof audience.assessmentId === "string" &&
      typeof audience.publicationId === "string",
  );

  if (!validAudiences.length) {
    return [];
  }

  const assessmentIds = validAudiences.map((audience) => String(audience.assessmentId));

  const assessments = await getAssignedAssessmentDocuments(env, assessmentIds);

  const authorizedPublications = new Set(
    validAudiences.map((audience) =>
      JSON.stringify([audience.assessmentId, audience.publicationId]),
    ),
  );

  const authorizedAssessments = assessments.filter((assessment) => {
    if (assessment.status !== "published" && assessment.status !== "closed") {
      return false;
    }

    return authorizedPublications.has(JSON.stringify([assessment.id, assessment.publicationId]));
  });

  const progressMap = await getStudentProgress(env, studentUid, authorizedAssessments);

  return authorizedAssessments
    .map((assessment) => {
      const progress = progressMap.get(assessment.id);

      if (!progress) {
        throw new StudentAssessmentError("Unable to determine assessment progress.", 409);
      }

      return prepareStudentAssessment(assessment, progress);
    })
    .sort((first, second) => Date.parse(String(first.endAt)) - Date.parse(String(second.endAt)));
}

// ==========================================
// GET SINGLE AUTHORIZED ASSESSMENT
// ==========================================

export async function getStudentAssessmentById(
  env: Env["Bindings"],
  studentUid: string,
  assessmentId: string,
) {
  let assessment: DecodedDocument;

  try {
    const document = await getDocument<FirestoreDocument>(env, "assessments", assessmentId);

    assessment = decodeFirestoreDocument(document);
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      throw new StudentAssessmentError("Assessment not found.", 404);
    }

    throw error;
  }

  if (assessment.status !== "published" && assessment.status !== "closed") {
    throw new StudentAssessmentError("Assessment not found.", 404);
  }

  if (typeof assessment.publicationId !== "string") {
    throw new StudentAssessmentError("Assessment not found.", 404);
  }

  const audienceId = `${assessment.publicationId}_${studentUid}`;

  let audience: DecodedDocument;

  try {
    const document = await getDocument<FirestoreDocument>(env, "assessmentAudiences", audienceId);

    audience = decodeFirestoreDocument(document);
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      throw new StudentAssessmentError("Assessment not found.", 404);
    }

    throw error;
  }

  if (
    audience.studentUid !== studentUid ||
    audience.assessmentId !== assessmentId ||
    audience.publicationId !== assessment.publicationId
  ) {
    throw new StudentAssessmentError("Assessment not found.", 404);
  }

  const progressMap = await getStudentProgress(env, studentUid, [assessment]);

  const progress = progressMap.get(assessment.id);

  if (!progress) {
    throw new StudentAssessmentError("Unable to determine assessment progress.", 409);
  }

  return prepareStudentAssessment(assessment, progress);
}
