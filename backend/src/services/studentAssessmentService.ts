import type { Env } from "../types/env";

import { getDocument, queryDocuments, FirestoreError } from "./firestoreAdmin";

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

// ==========================================
// SAFE STUDENT RESPONSE
// ==========================================

function prepareStudentAssessment(assessment: DecodedDocument) {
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

  return assessments
    .filter((assessment) => {
      if (assessment.status !== "published" && assessment.status !== "closed") {
        return false;
      }

      return authorizedPublications.has(JSON.stringify([assessment.id, assessment.publicationId]));
    })

    .map(prepareStudentAssessment)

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

  return prepareStudentAssessment(assessment);
}
