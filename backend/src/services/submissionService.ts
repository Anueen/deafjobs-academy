import type { Env } from "../types/env";

import {
  queryDocuments,
  batchGetDocuments,
} from "./firestoreAdmin";

import {
  decodeFirestoreDocument,
  type FirestoreDocument,
} from "../utils/firestoreDecoder";

import {
  getSubmissionDocument,
  getAttemptDocuments,
} from "./submissionGradingService";

type Bindings = Env["Bindings"];

export async function getSubmissions(
  env: Bindings
) {
  const documents =
    await queryDocuments<FirestoreDocument>(
      env,
      {
        from: [
          {
            collectionId: "submissions",
          },
        ],

        orderBy: [
          {
            field: {
              fieldPath: "submittedAt",
            },

            direction: "DESCENDING",
          },
        ],

        limit: 200,
      }
    );

  const submissions = documents.map(
    decodeFirestoreDocument
  );

  const studentIds = [
    ...new Set(
      submissions.map(
        (item) => String(item.studentUid)
      )
    ),
  ];

  const assessmentIds = [
    ...new Set(
      submissions.map(
        (item) => String(item.assessmentId)
      )
    ),
  ];

  const [students, assessments] =
    await Promise.all([
      studentIds.length
        ? batchGetDocuments<FirestoreDocument>(
            env,
            "users",
            studentIds
          )
        : Promise.resolve([]),

      assessmentIds.length
        ? batchGetDocuments<FirestoreDocument>(
            env,
            "assessments",
            assessmentIds
          )
        : Promise.resolve([]),
    ]);

  const studentMap = new Map(
    students
      .map(decodeFirestoreDocument)
      .map((student) => [
        student.id,
        student,
      ])
  );

  const assessmentMap = new Map(
    assessments
      .map(decodeFirestoreDocument)
      .map((assessment) => [
        assessment.id,
        assessment,
      ])
  );

  return submissions.map((item) => {
    const student = studentMap.get(
      String(item.studentUid)
    );

    const assessment = assessmentMap.get(
      String(item.assessmentId)
    );

    return {
      id: item.id,

      studentUid: item.studentUid,

      studentName:
        student?.name ?? "Unknown Student",

      assessmentId: item.assessmentId,

      assessmentTitle:
        assessment?.title ??
        "Unknown Assessment",

      assessmentType: item.assessmentType,

      submissionMode:
        item.submissionMode ?? "online",

      attemptNumber: item.attemptNumber,

      questionCount: item.questionCount ?? 0,

      answeredCount: item.answeredCount ?? 0,

      photoCount: item.photoCount ?? 0,

      totalMarks: item.totalMarks,

      passingMarks: item.passingMarks,

      obtainedMarks:
        item.obtainedMarks ?? null,

      automaticMarks:
        item.automaticMarks ?? 0,

      manualMarks:
        item.manualMarks ?? 0,

      gradingStatus: item.gradingStatus,

      submissionStatus:
        item.submissionStatus,

      resultStatus:
        item.resultStatus ?? "unpublished",

      submittedAt: item.submittedAt,
    };
  });
}

export async function getSubmissionDetails(
  env: Bindings,
  submissionId: string
) {
  const document =
    await getSubmissionDocument(
      env,
      submissionId
    );

  const submission =
    decodeFirestoreDocument(document);

  // Do not expose raw R2 keys.

  const {
    photos: _photos,
    ...safeSubmission
  } = submission;

  if (submission.submissionMode === "photo") {
    return {
      ...safeSubmission,
      questions: [],
    };
  }

  const attemptId = String(
    submission.attemptId
  );

  const [questions, responses, gradeDocuments] =
    await Promise.all([
      getAttemptDocuments(
        env,
        "assessmentAttemptQuestions",
        attemptId
      ),

      getAttemptDocuments(
        env,
        "assessmentAttemptResponses",
        attemptId
      ),

      queryDocuments<FirestoreDocument>(
        env,
        {
          from: [
            {
              collectionId: "submissionGrades",
            },
          ],

          where: {
            fieldFilter: {
              field: {
                fieldPath: "submissionId",
              },

              op: "EQUAL",

              value: {
                stringValue: submissionId,
              },
            },
          },

          limit: 101,
        }
      ),
    ]);

  const responseMap = new Map(
    responses
      .filter(
        (item) =>
          item.studentUid ===
          submission.studentUid
      )
      .map((item) => [
        item.questionId,
        item.response,
      ])
  );

  const gradeMap = new Map(
    gradeDocuments
      .map(decodeFirestoreDocument)
      .map((item) => [
        item.questionId,
        item,
      ])
  );

  return {
    ...safeSubmission,

    questions: questions
      .sort(
        (a, b) =>
          Number(a.position) -
          Number(b.position)
      )
      .map((question) => ({
        id: question.questionId,

        position: question.position,

        marks: question.marks,

        content: question.content,

        response:
          responseMap.get(
            question.questionId
          ) ?? null,

        grade:
          gradeMap.get(
            question.questionId
          ) ?? null,
      })),
  };
}
