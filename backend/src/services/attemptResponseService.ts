import type { Env } from "../types/env";

import type {
  SaveResponseInput,
} from "../validators/attemptSchema";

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
  isAttemptExpired,
} from "../utils/attemptUtils";

async function getOptionalDocument(
  env: Env["Bindings"],
  collection: string,
  id: string,
) {
  try {
    return await getDocument<FirestoreDocument>(
      env,
      collection,
      id,
    );
  } catch (error) {
    if (
      error instanceof FirestoreError &&
      error.status === 404
    ) {
      return null;
    }

    throw error;
  }
}

function hasAnswer(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === "boolean") {
    return true;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.some(hasAnswer);
  }

  if (typeof value === "object") {
    return Object.values(value).some(hasAnswer);
  }

  return false;
}

export async function saveAttemptResponse(
  env: Env["Bindings"],
  attemptId: string,
  studentUid: string,
  input: SaveResponseInput,
) {
  const attemptDocument = await getOptionalDocument(
    env,
    "assessmentAttempts",
    attemptId,
  );

  if (!attemptDocument) {
    throw new AttemptValidationError(
      "Attempt not found.",
      404,
    );
  }

  const attempt =
    decodeFirestoreDocument(attemptDocument);

  if (attempt.studentUid !== studentUid) {
    throw new AttemptValidationError(
      "Attempt not found.",
      404,
    );
  }

  if (attempt.status !== "in_progress") {
    throw new AttemptValidationError(
      "This attempt has already ended.",
      409,
    );
  }

  if (isAttemptExpired(String(attempt.expiresAt))) {
    throw new AttemptValidationError(
      "Attempt deadline has passed.",
      409,
    );
  }

  const assessmentDocument =
    await getOptionalDocument(
      env,
      "assessments",
      String(attempt.assessmentId),
    );

  if (!assessmentDocument) {
    throw new AttemptValidationError(
      "Assessment not found.",
      404,
    );
  }

  const assessment =
    decodeFirestoreDocument(assessmentDocument);

  if (
    assessment.status !== "published" ||
    assessment.publicationId !== attempt.publicationId
  ) {
    throw new AttemptValidationError(
      "Assessment is no longer available.",
      409,
    );
  }

  const responseId =
    `${attemptId}_${input.questionId}`;

  const questionDocument =
    await getOptionalDocument(
      env,
      "assessmentAttemptQuestions",
      responseId,
    );

  if (!questionDocument) {
    throw new AttemptValidationError(
      "Question not found in this attempt.",
      404,
    );
  }

  const question =
    decodeFirestoreDocument(questionDocument);

  if (
    question.attemptId !== attemptId ||
    question.questionId !== input.questionId ||
    question.publicationId !== attempt.publicationId
  ) {
    throw new AttemptValidationError(
      "Invalid attempt question.",
      409,
    );
  }

  const previousDocument =
    await getOptionalDocument(
      env,
      "assessmentAttemptResponses",
      responseId,
    );

  const previous = previousDocument
    ? decodeFirestoreDocument(previousDocument)
    : null;

  if (
    previous &&
    (
      previous.studentUid !== studentUid ||
      previous.attemptId !== attemptId
    )
  ) {
    throw new AttemptValidationError(
      "Invalid response.",
      409,
    );
  }

  const previousRevision = Number(
    previous?.revision ?? 0,
  );

  if (input.revision !== previousRevision) {
    throw new AttemptValidationError(
      "Answer has changed. Refresh and try again.",
      409,
    );
  }

  const wasAnswered = hasAnswer(previous?.response);

  const isAnswered = hasAnswer(input.response);

  const answeredCount =
    Number(attempt.answeredCount ?? 0) +
    Number(isAnswered) -
    Number(wasAnswered);

  if (
    !Number.isInteger(answeredCount) ||
    answeredCount < 0 ||
    answeredCount > Number(attempt.questionCount)
  ) {
    throw new AttemptValidationError(
      "Invalid answered question count.",
      409,
    );
  }

  const now = new Date();

  const revision = previousRevision + 1;

  const responseData: FirestoreFields = {
    attemptId,

    studentUid,

    questionId: input.questionId,

    response: input.response,

    revision,

    updatedAt: now,
  };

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

  attemptData.answeredCount = answeredCount;

  attemptData.updatedAt = now;

  attemptData.version =
    Number(attempt.version) + 1;

  if (
    !attemptDocument.updateTime ||
    !assessmentDocument.updateTime ||
    (previousDocument && !previousDocument.updateTime)
  ) {
    throw new AttemptValidationError(
      "Missing database revision.",
      409,
    );
  }

  // Prevent saving against a concurrently
  // closed assessment.

  const {
    id: _assessmentId,
    ...assessmentFields
  } = assessment;

  const assessmentData =
    assessmentFields as FirestoreFields;

  for (const [key, value] of Object.entries(
    assessmentDocument.fields,
  )) {
    if (typeof value.timestampValue === "string") {
      assessmentData[key] =
        new Date(value.timestampValue);
    }
  }

  if (isAttemptExpired(String(attempt.expiresAt))) {
    throw new AttemptValidationError(
      "Attempt deadline has passed.",
      409,
    );
  }

  try {
    await commitAtomicWrites(env, [
      {
        collection: "assessments",

        id: String(attempt.assessmentId),

        data: assessmentData,

        updateTime: assessmentDocument.updateTime,
      },

      {
        collection: "assessmentAttempts",

        id: attemptId,

        data: attemptData,

        updateTime: attemptDocument.updateTime,
      },

      {
        collection: "assessmentAttemptResponses",

        id: responseId,

        data: responseData,

        updateTime: previousDocument?.updateTime,
      },
    ]);
  } catch (error) {
    if (
      error instanceof FirestoreError &&
      [400, 409, 412].includes(error.status)
    ) {
      throw new AttemptValidationError(
        "Unable to save due to a concurrent update. Retry.",
        409,
      );
    }

    throw error;
  }

  return {
    questionId: input.questionId,

    revision,

    answeredCount,

    version: attemptData.version,

    savedAt: now.toISOString(),
  };
}
