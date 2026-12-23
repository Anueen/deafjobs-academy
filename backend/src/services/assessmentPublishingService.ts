import type { Env } from "../types/env";

import { assessmentSchema } from "../validators/assessmentSchema";

import { getDocument, commitAssessmentPublication, type FirestoreFields } from "./firestoreAdmin";

import { decodeFirestoreDocument, type FirestoreDocument } from "../utils/firestoreDecoder";

import { prepareAssessmentSnapshots } from "./assessmentSnapshotService";

import { prepareAssessmentAudience } from "./assessmentAudienceService";

import {
  PUBLISHING_LIMITS,
  canTransitionAssessment,
  type PublishingStatus,
} from "../constants/assessmentPublishing";

export class PublishingError extends Error {
  constructor(
    message: string,
    public status: 400 | 409 = 400,
  ) {
    super(message);
    this.name = "PublishingError";
  }
}

export async function publishAssessment(
  env: Env["Bindings"],
  assessmentId: string,
  teacherUid: string,
  expectedVersion: number,
) {
  const document = await getDocument<FirestoreDocument>(env, "assessments", assessmentId);

  const stored = decodeFirestoreDocument(document);

  if (stored.status !== "draft") {
    throw new PublishingError("Only draft assessments can be published.", 409);
  }

  if (stored.version !== expectedVersion) {
    throw new PublishingError("Assessment has changed. Refresh and try again.", 409);
  }

  if (!document.updateTime) {
    throw new PublishingError("Assessment version information is missing.");
  }

  const parsed = assessmentSchema.safeParse({
    type: stored.type,
    title: stored.title,
    description: stored.description,
    instructions: stored.instructions,
    levelId: stored.levelId,
    audience: stored.audience,
    submissionMode: stored.submissionMode,
    questionMode: stored.questionMode,
    questionIds: stored.questionIds,
    randomRules: stored.randomRules,
    totalMarks: stored.totalMarks,
    passingMarks: stored.passingMarks,
    startAt: stored.startAt,
    endAt: stored.endAt,
    settings: stored.settings,
  });

  if (!parsed.success) {
    throw new PublishingError("Invalid assessment configuration. Edit the draft.");
  }

  const assessment = parsed.data;

  if (new Date(assessment.endAt).getTime() <= Date.now()) {
    throw new PublishingError("The assessment deadline has already passed.");
  }

  const levelDocument = await getDocument<FirestoreDocument>(env, "levels", assessment.levelId);

  const level = decodeFirestoreDocument(levelDocument);

  if (level.active !== true) {
    throw new PublishingError("The selected level is disabled.");
  }

  const publicationId = crypto.randomUUID();

  const audience = await prepareAssessmentAudience(env, assessmentId, publicationId, assessment);

  const snapshots = await prepareAssessmentSnapshots(env, assessmentId, publicationId, assessment);

  const operations = [...snapshots.operations, ...audience.operations];

  if (operations.length + 1 > PUBLISHING_LIMITS.MAX_COMMIT_WRITES) {
    throw new PublishingError("Too many publication records for V1.");
  }

  const now = new Date();

  const assessmentData: FirestoreFields = {
    status: "published",

    publicationId,

    publishedBy: teacherUid,

    publishedAt: now,

    updatedAt: now,

    version: expectedVersion + 1,

    poolSize: snapshots.poolSize,

    questionCount: snapshots.questionCount,

    studentCount: audience.studentCount,
  };

  await commitAssessmentPublication(
    env,
    assessmentId,
    document.updateTime,
    assessmentData,
    operations,
  );

  return {
    assessmentId,
    publicationId,
    status: "published",
    version: expectedVersion + 1,
    poolSize: snapshots.poolSize,
    questionCount: snapshots.questionCount,
    totalMarks: snapshots.totalMarks,
    studentCount: audience.studentCount,
  };
}

// ==========================================
// CLOSE & ARCHIVE
// ==========================================

export async function transitionAssessment(
  env: Env["Bindings"],
  assessmentId: string,
  teacherUid: string,
  expectedVersion: number,
  nextStatus: "closed" | "archived",
) {
  const document = await getDocument<FirestoreDocument>(env, "assessments", assessmentId);

  const stored = decodeFirestoreDocument(document);

  if (stored.version !== expectedVersion) {
    throw new PublishingError("Assessment has changed. Refresh and try again.", 409);
  }

  if (!canTransitionAssessment(stored.status as PublishingStatus, nextStatus)) {
    throw new PublishingError(`Cannot change ${stored.status} to ${nextStatus}.`, 409);
  }

  if (!document.updateTime) {
    throw new PublishingError("Assessment version information is missing.");
  }

  const now = new Date();

  const updates: FirestoreFields = {
    status: nextStatus,
    version: expectedVersion + 1,
    updatedAt: now,
  };

  if (nextStatus === "closed") {
    updates.closedAt = now;
    updates.closedBy = teacherUid;
  }

  if (nextStatus === "archived") {
    updates.archivedAt = now;
    updates.archivedBy = teacherUid;
  }

  await commitAssessmentPublication(env, assessmentId, document.updateTime, updates, []);

  return {
    assessmentId,
    status: nextStatus,
    version: expectedVersion + 1,
  };
}
