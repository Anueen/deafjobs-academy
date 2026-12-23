import type { Env } from "../types/env";

import type { AssessmentInput } from "../validators/assessmentSchema";

import { batchGetDocuments, queryDocuments, type FirestoreFields } from "./firestoreAdmin";

import { decodeFirestoreDocument, type FirestoreDocument } from "../utils/firestoreDecoder";

import { PUBLISHING_LIMITS } from "../constants/assessmentPublishing";

export class SnapshotValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SnapshotValidationError";
  }
}

type QuestionData = {
  id: string;
  levelId: string;
  topicId: string;
  type: string;
  difficulty: "easy" | "medium" | "hard";
  marks: number;
  version: number;
  active: boolean;
};

type SnapshotOperation = {
  collection: string;
  id: string;
  data: FirestoreFields;
};

type SnapshotResult = {
  operations: SnapshotOperation[];
  poolSize: number;
  questionCount: number;
  totalMarks: number;
};

type QuestionPair = {
  question: QuestionData;
  content: FirestoreFields;
  answer: FirestoreFields;
};

// ==========================================
// VALIDATE QUESTION
// ==========================================

function validateQuestion(question: QuestionData, levelId: string) {
  if (!question.active) {
    throw new SnapshotValidationError(`Question ${question.id} is disabled.`);
  }

  if (question.levelId !== levelId) {
    throw new SnapshotValidationError(`Question ${question.id} belongs to another level.`);
  }

  if (!Number.isInteger(question.marks) || question.marks < 1 || question.marks > 100) {
    throw new SnapshotValidationError(`Invalid marks for question ${question.id}.`);
  }

  if (!Number.isInteger(question.version) || question.version < 1) {
    throw new SnapshotValidationError(`Invalid question version: ${question.id}.`);
  }
}

// ==========================================
// PUBLIC QUESTION CONTENT
// ==========================================

function preparePublicContent(question: Record<string, unknown>): FirestoreFields {
  const commonFields = ["type", "instruction", "question", "imageUrl", "marks", "gradingMode"];

  const typeFields: Record<string, string[]> = {
    mcq: ["options"],

    multiple_select: ["options"],

    fill_blank: ["sequence", "options"],

    true_false: [],

    matching: ["leftOptions", "rightOptions"],

    word_conversion: ["words"],

    picture_identification: ["options"],

    word_ordering: ["words"],

    short_answer: [],

    sentence_correction: [],

    paragraph: ["minWords", "maxWords"],

    picture_description: [],
  };

  const type = String(question.type);

  if (!Object.hasOwn(typeFields, type)) {
    throw new SnapshotValidationError(`Unsupported question type: ${type}.`);
  }

  const allowedFields = [...commonFields, ...typeFields[type]];

  return Object.fromEntries(
    allowedFields.filter((key) => question[key] !== undefined).map((key) => [key, question[key]]),
  ) as FirestoreFields;
}

// ==========================================
// PRIVATE ANSWER CONTENT
// ==========================================

function preparePrivateAnswer(answer: Record<string, unknown>): FirestoreFields {
  const allowedFields = [
    "type",
    "correctAnswer",
    "correctAnswers",
    "correctPairs",
    "correctOrder",
    "modelAnswer",
    "explanation",
    "gradingMode",
  ];

  return Object.fromEntries(
    allowedFields.filter((key) => answer[key] !== undefined).map((key) => [key, answer[key]]),
  ) as FirestoreFields;
}

// ==========================================
// LOAD QUESTION AND ANSWER
// ==========================================

async function loadQuestionPairs(
  env: Env["Bindings"],
  documents: FirestoreDocument[],
  levelId: string,
): Promise<QuestionPair[]> {
  const questions = documents.map((document) => {
    const decoded = decodeFirestoreDocument(document);

    const question = decoded as unknown as QuestionData;

    validateQuestion(question, levelId);

    return {
      decoded,
      question,
    };
  });

  const answerDocuments = await batchGetDocuments<FirestoreDocument>(
    env,
    "questionAnswers",
    questions.map(({ question }) => question.id),
  );

  const answerMap = new Map(
    answerDocuments.map((document) => {
      const answer = decodeFirestoreDocument(document);

      return [answer.id, answer] as const;
    }),
  );

  return questions.map(({ decoded, question }) => {
    const answer = answerMap.get(question.id);

    if (!answer) {
      throw new SnapshotValidationError(`Answer key missing for question ${question.id}.`);
    }

    if (
      answer.questionId !== question.id ||
      answer.type !== question.type ||
      answer.version !== question.version
    ) {
      throw new SnapshotValidationError(`Answer key mismatch for question ${question.id}.`);
    }

    return {
      question,

      content: preparePublicContent(decoded),

      answer: preparePrivateAnswer(answer),
    };
  });
}
// ==========================================
// FIXED QUESTION MODE
// ==========================================

async function loadFixedQuestions(
  env: Env["Bindings"],
  assessment: AssessmentInput,
): Promise<QuestionPair[]> {
  const questionIds = assessment.questionIds;

  const uniqueIds = [...new Set(questionIds)];

  if (uniqueIds.length === 0 || uniqueIds.length !== questionIds.length) {
    throw new SnapshotValidationError("Invalid fixed question selection.");
  }

  if (uniqueIds.length > PUBLISHING_LIMITS.MAX_FIXED_QUESTIONS) {
    throw new SnapshotValidationError("Fixed question count exceeds the allowed limit.");
  }

  const documents = await batchGetDocuments<FirestoreDocument>(env, "questions", uniqueIds);

  const documentMap = new Map(
    documents.map((document) => [document.name.split("/").pop() ?? "", document]),
  );

  // Preserve the teacher's selected question order.

  const orderedDocuments = questionIds.map((id) => {
    const document = documentMap.get(id);

    if (!document) {
      throw new SnapshotValidationError(`Question ${id} was not found.`);
    }

    return document;
  });

  const pairs = await loadQuestionPairs(env, orderedDocuments, assessment.levelId);

  const totalMarks = pairs.reduce((total, pair) => total + pair.question.marks, 0);

  if (totalMarks !== assessment.totalMarks) {
    throw new SnapshotValidationError("Fixed question marks do not match assessment marks.");
  }

  return pairs;
}
// ==========================================
// RANDOM QUESTION QUERY
// ==========================================

async function findRandomQuestions(
  env: Env["Bindings"],
  levelId: string,
  rule: AssessmentInput["randomRules"][number],
) {
  return queryDocuments<FirestoreDocument>(env, {
    from: [
      {
        collectionId: "questions",
      },
    ],

    where: {
      compositeFilter: {
        op: "AND",

        filters: [
          {
            fieldFilter: {
              field: { fieldPath: "levelId" },
              op: "EQUAL",
              value: { stringValue: levelId },
            },
          },

          {
            fieldFilter: {
              field: { fieldPath: "topicId" },
              op: "EQUAL",
              value: { stringValue: rule.topicId },
            },
          },

          {
            fieldFilter: {
              field: { fieldPath: "difficulty" },
              op: "EQUAL",
              value: {
                stringValue: rule.difficulty,
              },
            },
          },

          {
            fieldFilter: {
              field: { fieldPath: "marks" },
              op: "EQUAL",
              value: {
                integerValue: String(rule.marksPerQuestion),
              },
            },
          },

          {
            fieldFilter: {
              field: { fieldPath: "active" },
              op: "EQUAL",
              value: { booleanValue: true },
            },
          },
        ],
      },
    },

    limit: PUBLISHING_LIMITS.MAX_RANDOM_POOL_SIZE + 1,
  });
}

// ==========================================
// RANDOM QUESTION POOL
// ==========================================

async function loadRandomQuestionPool(
  env: Env["Bindings"],
  assessment: AssessmentInput,
): Promise<QuestionPair[]> {
  const pool = new Map<string, FirestoreDocument>();

  const ruleKeys = new Set<string>();

  if (assessment.randomRules.length === 0) {
    throw new SnapshotValidationError("Random question rules are required.");
  }

  const questionCount = assessment.randomRules.reduce((total, rule) => total + rule.count, 0);

  if (questionCount > PUBLISHING_LIMITS.MAX_RANDOM_QUESTIONS) {
    throw new SnapshotValidationError("Random question count exceeds the allowed limit.");
  }

  for (const rule of assessment.randomRules) {
    const ruleKey = JSON.stringify([rule.topicId, rule.difficulty, rule.marksPerQuestion]);

    if (ruleKeys.has(ruleKey)) {
      throw new SnapshotValidationError("Duplicate random question rules are not allowed.");
    }

    ruleKeys.add(ruleKey);

    const documents = await findRandomQuestions(env, assessment.levelId, rule);

    if (documents.length < rule.count) {
      throw new SnapshotValidationError(
        `Not enough ${rule.difficulty} questions ` +
          `for the selected topic. ` +
          `Required: ${rule.count}, ` +
          `Available: ${documents.length}.`,
      );
    }

    for (const document of documents) {
      const id = document.name.split("/").pop();

      if (!id) {
        throw new SnapshotValidationError("Invalid question document.");
      }

      pool.set(id, document);

      if (pool.size > PUBLISHING_LIMITS.MAX_RANDOM_POOL_SIZE) {
        throw new SnapshotValidationError(
          `Random question pool exceeds the allowed limit ` +
            `of ${PUBLISHING_LIMITS.MAX_RANDOM_POOL_SIZE}.`,
        );
      }
    }
  }

  return loadQuestionPairs(env, [...pool.values()], assessment.levelId);
}

// ==========================================
// PREPARE SNAPSHOT OPERATIONS
// ==========================================

export async function prepareAssessmentSnapshots(
  env: Env["Bindings"],
  assessmentId: string,
  publicationId: string,
  assessment: AssessmentInput,
): Promise<SnapshotResult> {
  // Photo homework does not require questions.

  if (assessment.submissionMode === "photo") {
    return {
      operations: [],
      poolSize: 0,
      questionCount: 0,
      totalMarks: assessment.totalMarks,
    };
  }

  const isRandom = assessment.questionMode === "random";

  const pairs = isRandom
    ? await loadRandomQuestionPool(env, assessment)
    : await loadFixedQuestions(env, assessment);

  const questionCount = isRandom
    ? assessment.randomRules.reduce((total, rule) => total + rule.count, 0)
    : pairs.length;

  const totalMarks = isRandom
    ? assessment.randomRules.reduce((total, rule) => total + rule.count * rule.marksPerQuestion, 0)
    : pairs.reduce((total, pair) => total + pair.question.marks, 0);

  if (questionCount < 1 || questionCount > PUBLISHING_LIMITS.MAX_RANDOM_QUESTIONS) {
    throw new SnapshotValidationError("Invalid assessment question count.");
  }

  if (totalMarks !== assessment.totalMarks || totalMarks > PUBLISHING_LIMITS.MAX_TOTAL_MARKS) {
    throw new SnapshotValidationError("Assessment total marks do not match.");
  }

  const operations: SnapshotOperation[] = [];

  pairs.forEach((pair, index) => {
    const snapshotId = `${publicationId}_${pair.question.id}`;

    operations.push({
      collection: "assessmentQuestions",

      id: snapshotId,

      data: {
        assessmentId,
        publicationId,

        questionId: pair.question.id,

        questionVersion: pair.question.version,

        position: index + 1,

        topicId: pair.question.topicId,

        difficulty: pair.question.difficulty,

        marks: pair.question.marks,

        content: pair.content,

        createdAt: new Date(),
      },
    });

    operations.push({
      collection: "assessmentAnswerKeys",

      id: snapshotId,

      data: {
        assessmentId,
        publicationId,

        questionId: pair.question.id,

        questionVersion: pair.question.version,

        answer: pair.answer,

        createdAt: new Date(),
      },
    });
  });

  return {
    operations,

    poolSize: pairs.length,

    questionCount,

    totalMarks,
  };
}
