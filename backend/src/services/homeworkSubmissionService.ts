import type { Env } from "../types/env";

import { HOMEWORK_LIMITS } from "../constants/homework";

import {
  getDocument,
  commitAtomicWrites,
  queryDocuments,
  FirestoreError,
  type FirestoreFields,
} from "./firestoreAdmin";
import { decodeFirestoreDocument, type FirestoreDocument } from "../utils/firestoreDecoder";

import { AttemptValidationError, createAttemptCounterId } from "../utils/attemptUtils";

import { uploadHomeworkPhoto, deleteHomeworkPhotos } from "./homeworkStorage";

type Bindings = Env["Bindings"];

async function getOptionalDocument(env: Bindings, collection: string, id: string) {
  try {
    return await getDocument<FirestoreDocument>(env, collection, id);
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      return null;
    }

    throw error;
  }
}

async function verifyHomeworkAccess(env: Bindings, assessmentId: string, studentUid: string) {
  const document = await getOptionalDocument(env, "assessments", assessmentId);

  if (!document) {
    throw new AttemptValidationError("Homework not found.", 404);
  }

  const assessment = decodeFirestoreDocument(document);

  if (assessment.type !== "homework" || assessment.submissionMode !== "photo") {
    throw new AttemptValidationError("Invalid notebook homework.", 400);
  }

  if (assessment.status !== "published" || typeof assessment.publicationId !== "string") {
    throw new AttemptValidationError("Homework is not available.", 403);
  }

  const publicationId = assessment.publicationId;

  const audience = await getOptionalDocument(
    env,
    "assessmentAudiences",
    `${publicationId}_${studentUid}`,
  );

  if (!audience) {
    throw new AttemptValidationError("You cannot access this homework.", 403);
  }

  const audienceData = decodeFirestoreDocument(audience);

  if (
    audienceData.studentUid !== studentUid ||
    audienceData.assessmentId !== assessmentId ||
    audienceData.publicationId !== publicationId
  ) {
    throw new AttemptValidationError("Homework access denied.", 403);
  }

  const startAt = Date.parse(String(assessment.startAt));

  const endAt = Date.parse(String(assessment.endAt));

  const now = Date.now();

  if (!Number.isFinite(startAt) || !Number.isFinite(endAt) || now < startAt || now >= endAt) {
    throw new AttemptValidationError("Homework submission is unavailable.", 403);
  }

  return {
    document,
    assessment,
    publicationId,
    endAt,
  };
}

export async function submitPhotoHomework(
  env: Bindings,
  assessmentId: string,
  studentUid: string,
  files: File[],
) {
  // Validate photo count.

  if (files.length < HOMEWORK_LIMITS.MIN_PHOTOS || files.length > HOMEWORK_LIMITS.MAX_PHOTOS) {
    throw new AttemptValidationError("Please upload between 1 and 5 photos.", 400);
  }

  let totalSize = 0;

  // Validate all files before uploading anything.

  for (const file of files) {
    if (
      file.type !== HOMEWORK_LIMITS.CONTENT_TYPE ||
      file.size === 0 ||
      file.size > HOMEWORK_LIMITS.MAX_PHOTO_SIZE
    ) {
      throw new AttemptValidationError("Each photo must be JPEG and within 500 KB.", 400);
    }

    const bytes = new Uint8Array(await file.arrayBuffer());

    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
      throw new AttemptValidationError("Invalid JPEG photo.", 400);
    }

    totalSize += file.size;
  }

  if (totalSize > HOMEWORK_LIMITS.MAX_TOTAL_SIZE) {
    throw new AttemptValidationError("Total photo size exceeds the limit.", 400);
  }

  const { assessment, publicationId, endAt } = await verifyHomeworkAccess(
    env,
    assessmentId,
    studentUid,
  );

  const settings = assessment.settings as {
    maxAttempts?: number;
  };

  const maxAttempts = settings?.maxAttempts ?? 1;

  const counterId = await createAttemptCounterId(assessmentId, publicationId, studentUid);

  const counterDocument = await getOptionalDocument(env, "assessmentAttemptCounters", counterId);

  const counter = counterDocument ? decodeFirestoreDocument(counterDocument) : null;

  const attemptsStarted = Number(counter?.attemptsStarted ?? 0);

  if (attemptsStarted >= maxAttempts) {
    throw new AttemptValidationError("Maximum homework submissions reached.", 409);
  }

  const attemptNumber = attemptsStarted + 1;

  const submissionId = crypto.randomUUID();

  const uploadedKeys: string[] = [];

  const photos: {
    key: string;
    size: number;
    contentType: string;
  }[] = [];

  let commitStarted = false;

  try {
    // Upload private photos.

    for (let index = 0; index < files.length; index++) {
      const filename = `photo-${String(index + 1).padStart(2, "0")}.jpg`;

      const key = ["homework", assessmentId, studentUid, submissionId, filename].join("/");

      uploadedKeys.push(key);

      const photo = await uploadHomeworkPhoto(env, key, files[index]);

      photos.push(photo);
    }

    // Recheck availability after uploading.

    const latest = await verifyHomeworkAccess(env, assessmentId, studentUid);

    if (latest.publicationId !== publicationId || Date.now() >= endAt) {
      throw new AttemptValidationError("Homework submission has expired.", 403);
    }

    const now = new Date();

    const submission: FirestoreFields = {
      attemptId: submissionId,
      assessmentId,
      publicationId,
      studentUid,

      assessmentType: "homework",
      submissionMode: "photo",

      attemptNumber,

      questionCount: 0,
      answeredCount: 0,

      photoCount: photos.length,
      photos: photos.map((photo) => ({
        ...photo,
      })),

      totalSize,

      totalMarks: Number(assessment.totalMarks),
      passingMarks: Number(assessment.passingMarks),

      obtainedMarks: null,
      gradingStatus: "pending",
      submissionStatus: "submitted",

      submissionReason: "manual",

      submittedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const counterData: FirestoreFields = {
      assessmentId,
      publicationId,
      studentUid,

      attemptsStarted: attemptNumber,
      activeAttemptId: null,

      createdAt: counter?.createdAt ? new Date(String(counter.createdAt)) : now,

      updatedAt: now,
    };

    // Atomically save submission and attempt counter.

    commitStarted = true;

    await commitAtomicWrites(env, [
      {
        collection: "submissions",
        id: submissionId,
        data: submission,
        exists: false,
      },
      {
        collection: "assessmentAttemptCounters",
        id: counterId,
        data: counterData,

        ...(counterDocument
          ? {
              updateTime: counterDocument.updateTime,
            }
          : {
              exists: false,
            }),
      },
    ]);

    return {
      id: submissionId,
      assessmentId,
      attemptNumber,
      photoCount: photos.length,
      totalSize,
      status: "submitted",
      gradingStatus: "pending",
      submittedAt: now.toISOString(),
    };
  } catch (error) {
    // Delete uploaded photos when failure occurs
    // before the Firestore commit.

    if (!commitStarted) {
      try {
        await deleteHomeworkPhotos(env, uploadedKeys);
      } catch {
        console.error("Homework photo cleanup failed.", submissionId);
      }
    }

    // Do not delete photos after an uncertain commit.
    // The submission may already exist in Firestore.

    if (error instanceof FirestoreError && [409, 412].includes(error.status)) {
      throw new AttemptValidationError(
        "Submission conflict. Please refresh and check your homework.",
        409,
      );
    }

    throw error;
  }
}
export async function getHomeworkSubmissions(
  env: Bindings,
  assessmentId: string,
  studentUid: string,
) {
  const documents = await queryDocuments<FirestoreDocument>(env, {
    from: [
      {
        collectionId: "submissions",
      },
    ],

    where: {
      compositeFilter: {
        op: "AND",

        filters: [
          {
            fieldFilter: {
              field: {
                fieldPath: "assessmentId",
              },

              op: "EQUAL",

              value: {
                stringValue: assessmentId,
              },
            },
          },

          {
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
        ],
      },
    },

    limit: 20,
  });

  return documents
    .map(decodeFirestoreDocument)
    .filter(
      (item) =>
        item.assessmentType === "homework" &&
        item.submissionMode === "photo" &&
        item.studentUid === studentUid,
    )
    .map((item) => ({
      id: item.id,
      assessmentId: item.assessmentId,
      attemptNumber: item.attemptNumber,

      photoCount: item.photoCount,

      totalMarks: item.totalMarks,
      obtainedMarks: item.resultStatus === "published" ? item.obtainedMarks : null,

      gradingStatus: item.resultStatus === "published" ? "graded" : "pending",

      status: item.submissionStatus,

      submittedAt: item.submittedAt,
    }))
    .sort((a, b) => Number(b.attemptNumber) - Number(a.attemptNumber));
}
