import type { Env } from "../types/env";

import {
  getDocument,
  commitAtomicWrites,
  FirestoreError,
  type FirestoreFields,
} from "./firestoreAdmin";

import {
  decodeFirestoreDocument,
  type FirestoreDocument,
} from "../utils/firestoreDecoder";

import {
  AttemptValidationError,
  createAttemptCounterId,
  isAttemptExpired,
} from "../utils/attemptUtils";

export async function submitAttempt(
  env: Env["Bindings"],
  attemptId: string,
  studentUid: string,
  expectedVersion?: number,
) {
  // 1. Load attempt

  let attemptDocument: FirestoreDocument;

  try {
    attemptDocument =
      await getDocument<FirestoreDocument>(
        env,
        "assessmentAttempts",
        attemptId,
      );
  } catch (error) {
    if (
      error instanceof FirestoreError &&
      error.status === 404
    ) {
      throw new AttemptValidationError(
        "Attempt not found.",
        404,
      );
    }

    throw error;
  }

  const attempt =
    decodeFirestoreDocument(attemptDocument);

  // 2. Verify ownership

  if (attempt.studentUid !== studentUid) {
    throw new AttemptValidationError(
      "Attempt not found.",
      404,
    );
  }

  // 3. Handle duplicate submission

  if (
    ["submitted", "auto_submitted", "graded"].includes(
      String(attempt.status),
    )
  ) {
    return {
      attemptId,
      status: attempt.status,
      submittedAt: attempt.submittedAt,
      alreadySubmitted: true,
    };
  }

  if (attempt.status !== "in_progress") {
    throw new AttemptValidationError(
      "Invalid attempt status.",
      409,
    );
  }

  // 4. Verify assessment and deadline

  const assessmentDocument =
    await getDocument<FirestoreDocument>(
      env,
      "assessments",
      String(attempt.assessmentId),
    );

  const assessment =
    decodeFirestoreDocument(assessmentDocument);

  if (
    assessment.publicationId !==
    attempt.publicationId
  ) {
    throw new AttemptValidationError(
      "Invalid assessment publication.",
      409,
    );
  }

  const expired = isAttemptExpired(
    String(attempt.expiresAt),
  );

  const closed =
    assessment.status === "closed" ||
    assessment.status === "archived";

  const autoSubmit = expired || closed;

  if (
    assessment.status !== "published" &&
    !closed
  ) {
    throw new AttemptValidationError(
      "Assessment is unavailable.",
      409,
    );
  }

  if (
    !autoSubmit &&
    expectedVersion !== attempt.version
  ) {
    throw new AttemptValidationError(
      "Answers have changed. Refresh and try again.",
      409,
    );
  }

  // 5. Load attempt counter

  const counterId = await createAttemptCounterId(
    String(attempt.assessmentId),
    String(attempt.publicationId),
    studentUid,
  );

  const counterDocument =
    await getDocument<FirestoreDocument>(
      env,
      "assessmentAttemptCounters",
      counterId,
    );

  const counter =
    decodeFirestoreDocument(counterDocument);

  if (
    counter.studentUid !== studentUid ||
    counter.assessmentId !== attempt.assessmentId ||
    counter.publicationId !== attempt.publicationId ||
    counter.activeAttemptId !== attemptId
  ) {
    throw new AttemptValidationError(
      "Invalid active attempt.",
      409,
    );
  }

  if (
    !attemptDocument.updateTime ||
    !counterDocument.updateTime
  ) {
    throw new AttemptValidationError(
      "Missing database revision.",
      409,
    );
  }

  // 6. Prepare final submission

  const now = new Date();

  const status = autoSubmit
    ? "auto_submitted"
    : "submitted";

  const {
    id: _attemptId,
    ...attemptFields
  } = attempt;

  const attemptData =
    attemptFields as FirestoreFields;

  for (const [key, value] of Object.entries(
    attemptDocument.fields,
  )) {
    if (typeof value.timestampValue === "string") {
      attemptData[key] =
        new Date(value.timestampValue);
    }
  }

  attemptData.status = status;
  attemptData.submittedAt = now;
  attemptData.updatedAt = now;
  attemptData.version =
    Number(attempt.version) + 1;

  const {
    id: _counterId,
    ...counterFields
  } = counter;

  const counterData =
    counterFields as FirestoreFields;

  for (const [key, value] of Object.entries(
    counterDocument.fields,
  )) {
    if (typeof value.timestampValue === "string") {
      counterData[key] =
        new Date(value.timestampValue);
    }
  }

  counterData.activeAttemptId = null;
  counterData.updatedAt = now;

  const submissionData: FirestoreFields = {
    attemptId,

    assessmentId: String(attempt.assessmentId),

    publicationId: String(attempt.publicationId),

    studentUid,

    assessmentType: String(attempt.assessmentType),

    attemptNumber: Number(attempt.attemptNumber),

    questionCount: Number(attempt.questionCount),

    answeredCount: Number(attempt.answeredCount),

    totalMarks: Number(attempt.totalMarks),

    passingMarks: Number(attempt.passingMarks),

    obtainedMarks: null,

    gradingStatus: "pending",

    submissionStatus: status,

    submissionReason: expired
      ? "deadline"
      : closed
        ? "assessment_closed"
        : "manual",

    submittedAt: now,

    createdAt: now,

    updatedAt: now,
  };

  // 7. Save everything atomically

  try {
    await commitAtomicWrites(env, [
      {
        collection: "assessmentAttempts",
        id: attemptId,
        data: attemptData,
        updateTime: attemptDocument.updateTime,
      },

      {
        collection: "assessmentAttemptCounters",
        id: counterId,
        data: counterData,
        updateTime: counterDocument.updateTime,
      },

      {
        collection: "submissions",
        id: attemptId,
        data: submissionData,
      },
    ]);
  } catch (error) {
    if (
      error instanceof FirestoreError &&
      [400, 409, 412].includes(error.status)
    ) {
      throw new AttemptValidationError(
        "Submission changed. Refresh or retry.",
        409,
      );
    }

    throw error;
  }

  return {
    attemptId,

    status,

    submittedAt: now.toISOString(),

    answeredCount: attempt.answeredCount,

    questionCount: attempt.questionCount,

    alreadySubmitted: false,
  };
}
