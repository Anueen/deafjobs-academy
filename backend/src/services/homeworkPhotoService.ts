import type { Env } from "../types/env";

import {
  getDocument,
  FirestoreError,
} from "./firestoreAdmin";

import {
  decodeFirestoreDocument,
  type FirestoreDocument,
} from "../utils/firestoreDecoder";

import {
  AttemptValidationError,
} from "../utils/attemptUtils";

import {
  getHomeworkPhoto,
} from "./homeworkStorage";

export async function readSubmissionPhoto(
  env: Env["Bindings"],
  submissionId: string,
  photoIndex: number,
  requesterUid: string,
  role: "teacher" | "student"
) {
  let document: FirestoreDocument;

  try {
    document = await getDocument<FirestoreDocument>(
      env,
      "submissions",
      submissionId
    );
  } catch (error) {
    if (
      error instanceof FirestoreError &&
      error.status === 404
    ) {
      throw new AttemptValidationError(
        "Submission not found.",
        404
      );
    }

    throw error;
  }

  const submission =
    decodeFirestoreDocument(document);

  if (
    role === "student" &&
    submission.studentUid !== requesterUid
  ) {
    throw new AttemptValidationError(
      "Submission not found.",
      404
    );
  }

  if (
    submission.assessmentType !== "homework" ||
    submission.submissionMode !== "photo"
  ) {
    throw new AttemptValidationError(
      "Photo submission not found.",
      404
    );
  }

  const photos = submission.photos;

  if (
    !Array.isArray(photos) ||
    !Number.isInteger(photoIndex) ||
    photoIndex < 0 ||
    photoIndex >= photos.length
  ) {
    throw new AttemptValidationError(
      "Photo not found.",
      404
    );
  }

  const photo = photos[photoIndex] as {
    key?: string;
    contentType?: string;
  };

  const expectedPrefix = [
    "homework",
    submission.assessmentId,
    submission.studentUid,
    submissionId,
    "",
  ].join("/");

  if (
    typeof photo?.key !== "string" ||
    !photo.key.startsWith(expectedPrefix) ||
    photo.contentType !== "image/jpeg"
  ) {
    throw new AttemptValidationError(
      "Invalid photo reference.",
      400
    );
  }

  const object = await getHomeworkPhoto(
    env,
    photo.key
  );

  if (!object) {
    throw new AttemptValidationError(
      "Photo is no longer available.",
      404
    );
  }

  return object;
}
