import type { Env } from "../types/env";

import type { AssessmentInput } from "../validators/assessmentSchema";

import { queryDocuments, type FirestoreFields } from "./firestoreAdmin";

import { decodeFirestoreDocument, type FirestoreDocument } from "../utils/firestoreDecoder";

export class AudienceValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AudienceValidationError";
  }
}

async function queryCollection(
  env: Env["Bindings"],
  collectionId: string,
  field: string,
  value: string,
) {
  const documents = await queryDocuments<FirestoreDocument>(env, {
    from: [{ collectionId }],

    where: {
      fieldFilter: {
        field: { fieldPath: field },
        op: "EQUAL",
        value: { stringValue: value },
      },
    },

    limit: 1001,
  });

  if (documents.length > 1000) {
    throw new AudienceValidationError("Audience query exceeds the V1 publishing limit.");
  }

  return documents.map(decodeFirestoreDocument);
}

export async function prepareAssessmentAudience(
  env: Env["Bindings"],
  assessmentId: string,
  publicationId: string,
  assessment: AssessmentInput,
) {
  const [students, batches, enrollments] = await Promise.all([
    queryCollection(env, "users", "role", "student"),

    queryCollection(env, "batches", "levelId", assessment.levelId),

    queryCollection(env, "enrollments", "levelId", assessment.levelId),
  ]);

  const eligibleBatches = new Set(
    batches
      .filter((batch) => batch.status === "active" || batch.status === "upcoming")
      .map((batch) => batch.id),
  );

  if (assessment.audience.type === "batches") {
    for (const batchId of assessment.audience.batchIds) {
      if (!eligibleBatches.has(batchId)) {
        throw new AudienceValidationError("A selected batch is no longer eligible.");
      }
    }
  }

  const selectedBatches = new Set(assessment.audience.batchIds);

  const selectedStudents = new Set(assessment.audience.studentIds);

  const activeStudents = new Set(
    students.filter((student) => student.active === true).map((student) => student.id),
  );

  const eligibleStudents = new Set<string>();

  for (const enrollment of enrollments) {
    const studentUid = String(enrollment.studentUid);
    const batchId = String(enrollment.batchId);

    if (enrollment.status !== "enrolled") continue;

    if (!activeStudents.has(studentUid)) continue;

    if (!eligibleBatches.has(batchId)) continue;

    if (assessment.audience.type === "batches" && !selectedBatches.has(batchId)) {
      continue;
    }

    if (assessment.audience.type === "students" && !selectedStudents.has(studentUid)) {
      continue;
    }

    eligibleStudents.add(studentUid);
  }

  if (assessment.audience.type === "students") {
    for (const studentUid of selectedStudents) {
      if (!eligibleStudents.has(studentUid)) {
        throw new AudienceValidationError("A selected student is no longer eligible.");
      }
    }
  }

  if (eligibleStudents.size === 0) {
    throw new AudienceValidationError("No eligible students found for this assessment.");
  }

  const operations = [...eligibleStudents].map((studentUid) => ({
    collection: "assessmentAudiences",

    id: `${publicationId}_${studentUid}`,

    data: {
      assessmentId,
      publicationId,
      studentUid,
      levelId: assessment.levelId,
      createdAt: new Date(),
    } satisfies FirestoreFields,
  }));

  return {
    operations,
    studentCount: eligibleStudents.size,
  };
}
