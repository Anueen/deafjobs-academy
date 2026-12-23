import type { Env } from "../types/env";

import {
  getDocument,
  queryDocuments,
  batchGetDocuments,
  commitAtomicWrites,
  type FirestoreFields,
} from "./firestoreAdmin";

import {
  decodeFirestoreDocument,
  type FirestoreDocument,
} from "../utils/firestoreDecoder";

import {
  getSubmissionDocument,
  restoreFirestoreDates,
} from "./submissionGradingService";

import {
  validateMarks,
  calculatePercentage,
  calculateOutcome,
} from "../utils/gradingUtils";

import {
  AttemptValidationError,
} from "../utils/attemptUtils";

type Bindings = Env["Bindings"];

export async function publishResult(
  env: Bindings,
  submissionId: string,
  teacherUid: string
) {
  const document =
    await getSubmissionDocument(
      env,
      submissionId
    );

  const submission =
    decodeFirestoreDocument(document);

  if (submission.resultStatus === "published") {
    return {
      submissionId,
      status: "published",
      alreadyPublished: true,
    };
  }

  if (
    submission.gradingStatus !== "graded" ||
    typeof submission.obtainedMarks !== "number"
  ) {
    throw new AttemptValidationError(
      "Complete grading before publishing.",
      409
    );
  }

  const obtainedMarks =
    submission.obtainedMarks;

  const totalMarks =
    Number(submission.totalMarks);

  const passingMarks =
    Number(submission.passingMarks);

  if (
    totalMarks <= 0 ||
    !validateMarks(obtainedMarks, totalMarks) ||
    !validateMarks(passingMarks, totalMarks)
  ) {
    throw new Error(
      "Invalid result marks."
    );
  }

  const assessmentId =
    String(submission.assessmentId);

  const assessmentDocument =
    await getDocument<FirestoreDocument>(
      env,
      "assessments",
      assessmentId
    );

  const assessment =
    decodeFirestoreDocument(
      assessmentDocument
    );

  if (
    assessment.publicationId !==
      submission.publicationId
  ) {
    throw new Error(
      "Invalid assessment publication."
    );
  }

  const now = new Date();

  const percentage = calculatePercentage(
    obtainedMarks,
    totalMarks
  );

  const outcome = calculateOutcome(
    obtainedMarks,
    passingMarks
  );

  const result: FirestoreFields = {
    submissionId,

    assessmentId,

    assessmentTitle:
      String(assessment.title),

    publicationId:
      String(submission.publicationId),

    studentUid:
      String(submission.studentUid),

    assessmentType:
      String(submission.assessmentType),

    submissionMode:
      String(
        submission.submissionMode ?? "online"
      ),

    attemptNumber:
      Number(submission.attemptNumber),

    obtainedMarks,
    totalMarks,
    passingMarks,

    percentage,
    outcome,

    automaticMarks:
      Number(submission.automaticMarks ?? 0),

    manualMarks:
      Number(submission.manualMarks ?? 0),

    remarks:
      String(submission.remarks ?? ""),

    status: "published",

    gradedBy:
      typeof submission.gradedBy === "string"
        ? submission.gradedBy
        : null,

    gradedAt:
      new Date(String(submission.gradedAt)),

    publishedBy: teacherUid,
    publishedAt: now,

    createdAt: now,
    updatedAt: now,
  };

  await commitAtomicWrites(env, [
    {
      collection: "results",

      id: submissionId,

      exists: false,

      data: result,
    },

    {
      collection: "submissions",

      id: submissionId,

      updateTime: document.updateTime,

      data: {
        ...restoreFirestoreDates(submission),

        resultStatus: "published",

        publishedBy: teacherUid,
        publishedAt: now,

        updatedAt: now,
      },
    },
  ]);

  return {
    submissionId,
    status: "published",
    obtainedMarks,
    percentage,
    outcome,
    alreadyPublished: false,
  };
}

function safeResult(
  result: Record<string, unknown>
) {
  return {
    id: result.id,

    assessmentId: result.assessmentId,

    assessmentTitle: result.assessmentTitle,

    assessmentType: result.assessmentType,

    submissionMode: result.submissionMode,

    attemptNumber: result.attemptNumber,

    obtainedMarks: result.obtainedMarks,

    totalMarks: result.totalMarks,

    passingMarks: result.passingMarks,

    automaticMarks: result.automaticMarks,

    manualMarks: result.manualMarks,

    percentage: result.percentage,

    outcome: result.outcome,

    remarks: result.remarks,

    publishedAt: result.publishedAt,
  };
}

export async function getStudentResults(
  env: Bindings,
  studentUid: string
) {
  const documents =
    await queryDocuments<FirestoreDocument>(
      env,
      {
        from: [
          {
            collectionId: "results",
          },
        ],

        where: {
          compositeFilter: {
            op: "AND",

            filters: [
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

              {
                fieldFilter: {
                  field: {
                    fieldPath: "status",
                  },

                  op: "EQUAL",

                  value: {
                    stringValue: "published",
                  },
                },
              },
            ],
          },
        },

        orderBy: [
          {
            field: {
              fieldPath: "publishedAt",
            },

            direction: "DESCENDING",
          },
        ],

        limit: 200,
      }
    );

  return documents
    .map(decodeFirestoreDocument)
    .filter(
      (result) =>
        result.studentUid === studentUid &&
        result.status === "published"
    )
    .map(safeResult);
}

export async function getTeacherResults(
  env: Bindings
) {
  const documents =
    await queryDocuments<FirestoreDocument>(
      env,
      {
        from: [
          {
            collectionId: "results",
          },
        ],

        orderBy: [
          {
            field: {
              fieldPath: "publishedAt",
            },

            direction: "DESCENDING",
          },
        ],

        limit: 200,
      }
    );

  const results = documents
    .map(decodeFirestoreDocument)
    .filter(
      (result) => result.status === "published"
    );

  const studentIds = [
    ...new Set(
      results.map(
        (result) => String(result.studentUid)
      )
    ),
  ];

  const students = studentIds.length
    ? await batchGetDocuments<FirestoreDocument>(
        env,
        "users",
        studentIds
      )
    : [];

  const studentMap = new Map(
    students
      .map(decodeFirestoreDocument)
      .map((student) => [
        student.id,
        student.name,
      ])
  );

  return results.map((result) => ({
    ...safeResult(result),

    studentName:
      studentMap.get(
        String(result.studentUid)
      ) ?? "Unknown Student",
  }));
}
