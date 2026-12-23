import type { Env } from "../types/env";

import type { AssessmentInput } from "../validators/assessmentSchema";

import { getDocument, type FirestoreFields } from "./firestoreAdmin";

type Bindings = Env["Bindings"];

type FirestoreDocument = {
  updateTime?: string;

  fields?: Record<
    string,
    {
      stringValue?: string;
      booleanValue?: boolean;
      integerValue?: string;
    }
  >;
};

export class AssessmentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AssessmentValidationError";
  }
}

export const validateAssessmentReferences = async (env: Bindings, data: AssessmentInput) => {
  // VALIDATE LEVEL

  const level = await getDocument<FirestoreDocument>(env, "levels", data.levelId);

  if (level.fields?.active?.booleanValue !== true) {
    throw new AssessmentValidationError("Selected level is inactive");
  }

  // VALIDATE BATCHES

  for (const batchId of data.audience.batchIds) {
    const batch = await getDocument<FirestoreDocument>(env, "batches", batchId);

    const fields = batch.fields;

    if (fields?.levelId?.stringValue !== data.levelId) {
      throw new AssessmentValidationError("Selected batch belongs to a different level");
    }

    if (!["upcoming", "active"].includes(fields?.status?.stringValue ?? "")) {
      throw new AssessmentValidationError("Selected batch is unavailable");
    }
  }

  // VALIDATE STUDENTS

  for (const studentId of data.audience.studentIds) {
    const student = await getDocument<FirestoreDocument>(env, "users", studentId);

    const fields = student.fields;

    if (fields?.role?.stringValue !== "student" || fields?.active?.booleanValue !== true) {
      throw new AssessmentValidationError("Selected student is unavailable");
    }
  }

  // VALIDATE FIXED QUESTIONS

  if (data.submissionMode === "online" && data.questionMode === "fixed") {
    let calculatedMarks = 0;

    for (const questionId of data.questionIds) {
      const question = await getDocument<FirestoreDocument>(env, "questions", questionId);

      const fields = question.fields;

      if (fields?.active?.booleanValue !== true) {
        throw new AssessmentValidationError(`Question ${questionId} is inactive`);
      }

      if (fields?.levelId?.stringValue !== data.levelId) {
        throw new AssessmentValidationError("Question belongs to a different level");
      }

      const marks = Number(fields?.marks?.integerValue ?? 0);

      if (!Number.isInteger(marks) || marks < 1 || marks > 100) {
        throw new AssessmentValidationError("Question has invalid marks");
      }

      calculatedMarks += marks;
    }

    if (calculatedMarks !== data.totalMarks) {
      throw new AssessmentValidationError(`Total marks must be ${calculatedMarks}`);
    }
  }

  // VALIDATE RANDOM QUESTION TOPICS

  const topicIds = [...new Set(data.randomRules.map((rule) => rule.topicId))];

  for (const topicId of topicIds) {
    const topic = await getDocument<FirestoreDocument>(env, "topics", topicId);

    if (
      topic.fields?.active?.booleanValue !== true ||
      topic.fields?.levelId?.stringValue !== data.levelId
    ) {
      throw new AssessmentValidationError("Invalid random question topic");
    }
  }
};

export const prepareAssessmentDocument = (data: AssessmentInput): FirestoreFields => {
  return {
    type: data.type,

    title: data.title,

    description: data.description,

    instructions: data.instructions,

    levelId: data.levelId,

    audience: {
      type: data.audience.type,
      batchIds: data.audience.batchIds,
      studentIds: data.audience.studentIds,
    },

    submissionMode: data.submissionMode,

    questionMode: data.questionMode,

    questionIds: data.questionIds,

    randomRules: data.randomRules.map((rule) => ({
      topicId: rule.topicId,
      difficulty: rule.difficulty,
      count: rule.count,
      marksPerQuestion: rule.marksPerQuestion,
    })),

    totalMarks: data.totalMarks,

    passingMarks: data.passingMarks,

    startAt: new Date(data.startAt),

    endAt: new Date(data.endAt),

    settings: {
      ...data.settings,
    },
  };
};
