import type { Env } from "../types/env";

import {
  getDocument,
  queryDocuments,
  batchGetDocuments,
  commitAtomicWrites,
  FirestoreError,
  type FirestoreFields,
} from "./firestoreAdmin";

import { decodeFirestoreDocument, type FirestoreDocument } from "../utils/firestoreDecoder";

import { AttemptValidationError } from "../utils/attemptUtils";

import { evaluateAnswer } from "../utils/evaluateAnswer";

import { calculateGradingSummary } from "../utils/gradingUtils";

import type { QuestionGrade } from "../types/grading";

type Bindings = Env["Bindings"];

export async function getSubmissionDocument(env: Bindings, submissionId: string) {
  try {
    return await getDocument<FirestoreDocument>(env, "submissions", submissionId);
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      throw new AttemptValidationError("Submission not found.", 404);
    }

    throw error;
  }
}

export async function getAttemptDocuments(env: Bindings, collection: string, attemptId: string) {
  const documents = await queryDocuments<FirestoreDocument>(env, {
    from: [
      {
        collectionId: collection,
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

  if (documents.length > 100) {
    throw new Error("Attempt document limit exceeded.");
  }

  return documents.map(decodeFirestoreDocument);
}

export function restoreFirestoreDates(data: Record<string, unknown>): FirestoreFields {
  const result = {
    ...data,
  };

  delete result.id;

  for (const field of ["createdAt", "updatedAt", "submittedAt", "gradedAt", "publishedAt"]) {
    if (typeof result[field] === "string") {
      result[field] = new Date(result[field] as string);
    }
  }

  return result as FirestoreFields;
}

export async function gradeSubmission(env: Bindings, submissionId: string, teacherUid: string) {
  const document = await getSubmissionDocument(env, submissionId);

  const submission = decodeFirestoreDocument(document);

  // Prevent accidental duplicate grading.

  if (submission.gradingStatus !== "pending") {
    return {
      submissionId,
      gradingStatus: submission.gradingStatus,

      obtainedMarks: submission.obtainedMarks,

      alreadyProcessed: true,
    };
  }

  if (!["submitted", "auto_submitted"].includes(String(submission.submissionStatus))) {
    throw new AttemptValidationError("Submission is not ready for grading.", 409);
  }

  const now = new Date();

  // PHOTO HOMEWORK:
  // No automatic questions to evaluate.

  if (submission.submissionMode === "photo") {
    await commitAtomicWrites(env, [
      {
        collection: "submissions",
        id: submissionId,

        updateTime: document.updateTime,

        data: {
          ...restoreFirestoreDates(submission),

          gradingStatus: "manual_review",

          automaticMarks: 0,
          manualMarks: 0,

          obtainedMarks: null,

          updatedAt: now,
        },
      },
    ]);

    return {
      submissionId,
      gradingStatus: "manual_review",
      obtainedMarks: null,
      alreadyProcessed: false,
    };
  }

  // ONLINE ASSESSMENT

  const attemptId = String(submission.attemptId);

  const publicationId = String(submission.publicationId);

  const attemptDocument = await getDocument<FirestoreDocument>(
    env,
    "assessmentAttempts",
    attemptId,
  );

  const attempt = decodeFirestoreDocument(attemptDocument);

  if (
    attempt.studentUid !== submission.studentUid ||
    attempt.assessmentId !== submission.assessmentId ||
    attempt.publicationId !== publicationId ||
    !["submitted", "auto_submitted"].includes(String(attempt.status))
  ) {
    throw new AttemptValidationError("Invalid submitted attempt.", 409);
  }

  const [questions, responses] = await Promise.all([
    getAttemptDocuments(env, "assessmentAttemptQuestions", attemptId),

    getAttemptDocuments(env, "assessmentAttemptResponses", attemptId),
  ]);

  if (questions.length === 0 || questions.length !== Number(submission.questionCount)) {
    throw new Error("Attempt question count mismatch.");
  }

  const questionIds = new Set<string>();

  for (const question of questions) {
    if (
      typeof question.questionId !== "string" ||
      questionIds.has(question.questionId) ||
      question.assessmentId !== submission.assessmentId ||
      question.publicationId !== publicationId
    ) {
      throw new Error("Invalid attempt question.");
    }

    questionIds.add(question.questionId);
  }

  // Load private answer snapshots.

  const answerIds = questions.map((question) => `${publicationId}_${question.questionId}`);

  const answerDocuments = await batchGetDocuments<FirestoreDocument>(
    env,
    "assessmentAnswerKeys",
    answerIds,
  );

  const answerMap = new Map(
    answerDocuments.map(decodeFirestoreDocument).map((answer) => [answer.id, answer]),
  );

  const responseMap = new Map<string, unknown>();

  for (const response of responses) {
    if (
      response.studentUid !== submission.studentUid ||
      typeof response.questionId !== "string" ||
      !questionIds.has(response.questionId) ||
      responseMap.has(response.questionId)
    ) {
      throw new Error("Invalid saved response.");
    }

    responseMap.set(response.questionId, response.response);
  }

  const grades: QuestionGrade[] = [];

  for (const question of questions) {
    const questionId = String(question.questionId);

    const answerSnapshot = answerMap.get(`${publicationId}_${questionId}`);

    if (
      !answerSnapshot ||
      answerSnapshot.questionId !== questionId ||
      answerSnapshot.assessmentId !== submission.assessmentId ||
      answerSnapshot.publicationId !== publicationId ||
      answerSnapshot.questionVersion !== question.questionVersion
    ) {
      throw new Error("Answer snapshot mismatch.");
    }

    const content = question.content as Record<string, unknown>;

    const answer = answerSnapshot.answer as Record<string, unknown>;

    if (
      !content ||
      !answer ||
      typeof content.type !== "string" ||
      !["automatic", "manual"].includes(String(content.gradingMode))
    ) {
      throw new Error("Invalid grading snapshot.");
    }

    const grade = evaluateAnswer(
      {
        id: questionId,

        type: content.type,

        marks: Number(question.marks),

        gradingMode: content.gradingMode as "automatic" | "manual",
      },

      answer,

      responseMap.get(questionId),
    );

    grades.push(grade);
  }

  const summary = calculateGradingSummary(
    grades,
    Number(submission.totalMarks),
    Number(submission.passingMarks),
  );

  const completed = summary.gradingStatus === "graded";

  // Save question grades and submission
  // summary in one atomic operation.

  const operations = grades.map((grade) => ({
    collection: "submissionGrades",

    id: `${submissionId}_${grade.questionId}`,

    exists: false,

    data: {
      ...grade,

      submissionId,
      attemptId,

      assessmentId: String(submission.assessmentId),

      publicationId,

      studentUid: String(submission.studentUid),

      gradedBy: grade.graded ? null : null,

      gradedAt: grade.graded ? now : null,

      createdAt: now,
      updatedAt: now,
    } as FirestoreFields,
  }));

  await commitAtomicWrites(env, [
    ...operations,

    {
      collection: "submissions",

      id: submissionId,

      updateTime: document.updateTime,

      data: {
        ...restoreFirestoreDates(submission),

        ...summary,

        resultStatus: "unpublished",

        gradingStartedBy: teacherUid,

        gradedAt: completed ? now : null,

        updatedAt: now,
      },
    },
  ]);

  return {
    submissionId,

    ...summary,

    alreadyProcessed: false,
  };
}
