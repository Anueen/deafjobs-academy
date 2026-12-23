import type { Env } from "../types/env";

import type {
  QuestionGrade,
} from "../types/grading";

import type {
  ManualGradingInput,
} from "../validators/gradingSchema";

import {
  queryDocuments,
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
  calculateGradingSummary,
} from "../utils/gradingUtils";

import {
  AttemptValidationError,
} from "../utils/attemptUtils";

type Bindings = Env["Bindings"];

export async function saveManualGrades(
  env: Bindings,
  submissionId: string,
  teacherUid: string,
  input: ManualGradingInput
) {
  const document =
    await getSubmissionDocument(
      env,
      submissionId
    );

  const submission =
    decodeFirestoreDocument(document);

  if (submission.resultStatus === "published") {
    throw new AttemptValidationError(
      "Published results cannot be modified.",
      409
    );
  }

  if (
    submission.gradingStatus !== "manual_review"
  ) {
    throw new AttemptValidationError(
      "Submission is not awaiting manual grading.",
      409
    );
  }

  const totalMarks = Number(
    submission.totalMarks
  );

  const passingMarks = Number(
    submission.passingMarks
  );

  if (
    totalMarks <= 0 ||
    totalMarks > 1000 ||
    !validateMarks(passingMarks, totalMarks)
  ) {
    throw new Error(
      "Invalid assessment marks."
    );
  }

  const now = new Date();

  // NOTEBOOK HOMEWORK

  if (submission.submissionMode === "photo") {
    const marks = input.photoMarks;

    if (
      marks === undefined ||
      input.grades.length > 0 ||
      !validateMarks(marks, totalMarks)
    ) {
      throw new AttemptValidationError(
        "Invalid homework marks.",
        400
      );
    }

    const percentage = calculatePercentage(
      marks,
      totalMarks
    );

    const outcome = calculateOutcome(
      marks,
      passingMarks
    );

    await commitAtomicWrites(env, [
      {
        collection: "submissions",
        id: submissionId,

        updateTime: document.updateTime,

        data: {
          ...restoreFirestoreDates(submission),

          automaticMarks: 0,
          manualMarks: marks,

          obtainedMarks: marks,
          percentage,
          outcome,

          remarks: input.remarks,

          gradingStatus: "graded",
          resultStatus: "unpublished",

          gradedBy: teacherUid,
          gradedAt: now,
          updatedAt: now,
        },
      },
    ]);

    return {
      submissionId,
      obtainedMarks: marks,
      percentage,
      outcome,
      gradingStatus: "graded",
    };
  }

  // ONLINE WRITTEN QUESTIONS

  if (input.photoMarks !== undefined) {
    throw new AttemptValidationError(
      "Invalid online grading request.",
      400
    );
  }

  const documents =
    await queryDocuments<FirestoreDocument>(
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
    );

  if (
    documents.length === 0 ||
    documents.length > 100 ||
    documents.length !== submission.questionCount
  ) {
    throw new Error(
      "Invalid submission grade records."
    );
  }

  const records = documents.map(
    (document) => ({
      document,
      data: decodeFirestoreDocument(document),
    })
  );

  for (const { data } of records) {
    if (
      data.submissionId !== submissionId ||
      data.studentUid !== submission.studentUid ||
      data.assessmentId !== submission.assessmentId ||
      data.publicationId !== submission.publicationId ||
      typeof data.questionId !== "string" ||
      !["automatic", "manual"].includes(
        String(data.gradingMode)
      )
    ) {
      throw new Error(
        "Invalid grade ownership."
      );
    }
  }

  const manualRecords = records.filter(
    ({ data }) =>
      data.gradingMode === "manual"
  );

  const inputMap = new Map(
    input.grades.map(
      (grade) => [grade.questionId, grade]
    )
  );

  if (
    manualRecords.length === 0 ||
    inputMap.size !== manualRecords.length
  ) {
    throw new AttemptValidationError(
      "Please grade every manual question.",
      400
    );
  }

  const finalGrades: QuestionGrade[] = [];

  const operations: {
    collection: string;
    id: string;
    data: FirestoreFields;
    updateTime?: string;
  }[] = [];

  for (const { document, data } of records) {
    const questionId = String(
      data.questionId
    );

    const maxMarks = Number(
      data.maxMarks
    );

    if (data.gradingMode === "automatic") {
      finalGrades.push({
        questionId,

        gradingMode: "automatic",

        maxMarks,

        obtainedMarks:
          data.obtainedMarks as number | null,

        isCorrect:
          data.isCorrect as boolean | null,

        feedback: String(
          data.feedback ?? ""
        ),

        graded: data.graded === true,
      });

      continue;
    }

    const inputGrade =
      inputMap.get(questionId);

    if (
      !inputGrade ||
      !validateMarks(
        inputGrade.obtainedMarks,
        maxMarks
      )
    ) {
      throw new AttemptValidationError(
        "Invalid marks for a manual question.",
        400
      );
    }

    const grade: QuestionGrade = {
      questionId,

      gradingMode: "manual",

      maxMarks,

      obtainedMarks:
        inputGrade.obtainedMarks,

      isCorrect: null,

      feedback: inputGrade.feedback,

      graded: true,
    };

    finalGrades.push(grade);

    operations.push({
      collection: "submissionGrades",

      id: String(data.id),

      updateTime: document.updateTime,

      data: {
        ...restoreFirestoreDates(data),

        ...grade,

        gradedBy: teacherUid,
        gradedAt: now,
        updatedAt: now,
      },
    });
  }

  const summary = calculateGradingSummary(
    finalGrades,
    totalMarks,
    passingMarks
  );

  if (summary.gradingStatus !== "graded") {
    throw new Error(
      "Grading is incomplete."
    );
  }

  operations.push({
    collection: "submissions",

    id: submissionId,

    updateTime: document.updateTime,

    data: {
      ...restoreFirestoreDates(submission),

      ...summary,

      remarks: input.remarks,

      resultStatus: "unpublished",

      gradedBy: teacherUid,
      gradedAt: now,
      updatedAt: now,
    },
  });

  await commitAtomicWrites(
    env,
    operations
  );

  return {
    submissionId,
    ...summary,
  };
}
