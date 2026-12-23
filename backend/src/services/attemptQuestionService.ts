import type { Env } from "../types/env";

import type {
  AssessmentInput,
} from "../validators/assessmentSchema";

import {
  queryDocuments,
  type FirestoreFields,
} from "./firestoreAdmin";

import {
  decodeFirestoreDocument,
  type FirestoreDocument,
} from "../utils/firestoreDecoder";

import {
  AttemptValidationError,
  secureShuffle,
} from "../utils/attemptUtils";

import {
  PUBLISHING_LIMITS,
} from "../constants/assessmentPublishing";

type SnapshotQuestion = {
  id: string;
  assessmentId: string;
  publicationId: string;
  questionId: string;
  questionVersion: number;
  position: number;
  topicId: string;
  difficulty: string;
  marks: number;
  content: FirestoreFields;
};

type SelectedQuestion = {
  questionId: string;
  questionVersion: number;
  position: number;
  marks: number;
  content: FirestoreFields;
};

// ==========================================
// LOAD PUBLISHED QUESTIONS
// ==========================================

async function loadPublishedQuestions(
  env: Env["Bindings"],
  assessmentId: string,
  publicationId: string,
): Promise<SnapshotQuestion[]> {
  const documents =
    await queryDocuments<FirestoreDocument>(
      env,
      {
        from: [
          {
            collectionId: "assessmentQuestions",
          },
        ],

        where: {
          fieldFilter: {
            field: {
              fieldPath: "publicationId",
            },

            op: "EQUAL",

            value: {
              stringValue: publicationId,
            },
          },
        },

        limit:
          PUBLISHING_LIMITS.MAX_RANDOM_POOL_SIZE + 1,
      },
    );

  if (
    documents.length >
    PUBLISHING_LIMITS.MAX_RANDOM_POOL_SIZE
  ) {
    throw new AttemptValidationError(
      "Invalid published question pool.",
      409,
    );
  }

  const questions = documents.map(
    (document) =>
      decodeFirestoreDocument(
        document,
      ) as unknown as SnapshotQuestion,
  );

  const seen = new Set<string>();

  for (const question of questions) {
    if (
      question.assessmentId !== assessmentId ||
      question.publicationId !== publicationId ||
      typeof question.questionId !== "string" ||
      !question.questionId ||
      !Number.isInteger(question.questionVersion) ||
      question.questionVersion < 1 ||
      !Number.isInteger(question.marks) ||
      question.marks < 1 ||
      question.marks > 100 ||
      !question.content ||
      typeof question.content !== "object" ||
      Array.isArray(question.content) ||
      seen.has(question.questionId)
    ) {
      throw new AttemptValidationError(
        "Invalid published question.",
        409,
      );
    }

    seen.add(question.questionId);
  }

  return questions;
}

// ==========================================
// FIXED QUESTION SELECTION
// ==========================================

function selectFixedQuestions(
  pool: SnapshotQuestion[],
  assessment: AssessmentInput,
): SnapshotQuestion[] {
  const questionMap = new Map(
    pool.map((question) => [
      question.questionId,
      question,
    ]),
  );

  return assessment.questionIds.map((id) => {
    const question = questionMap.get(id);

    if (!question) {
      throw new AttemptValidationError(
        "A published question is missing.",
        409,
      );
    }

    return question;
  });
}

// ==========================================
// RANDOM QUESTION SELECTION
// ==========================================

function selectRandomQuestions(
  pool: SnapshotQuestion[],
  assessment: AssessmentInput,
): SnapshotQuestion[] {
  const selected: SnapshotQuestion[] = [];

  const selectedIds = new Set<string>();

  for (const rule of assessment.randomRules) {
    const eligible = pool.filter(
      (question) =>
        question.topicId === rule.topicId &&
        question.difficulty === rule.difficulty &&
        question.marks === rule.marksPerQuestion &&
        !selectedIds.has(question.questionId),
    );

    if (eligible.length < rule.count) {
      throw new AttemptValidationError(
        "Not enough published questions.",
        409,
      );
    }

    const chosen = secureShuffle(eligible).slice(
      0,
      rule.count,
    );

    for (const question of chosen) {
      selected.push(question);

      selectedIds.add(question.questionId);
    }
  }

  return selected;
}

// ==========================================
// SHUFFLE QUESTION OPTIONS
// ==========================================

function prepareQuestionContent(
  content: FirestoreFields,
  shuffleOptions: boolean,
): FirestoreFields {
  const result = structuredClone(content);

  if (!shuffleOptions) {
    return result;
  }

  switch (result.type) {
    case "mcq":
    case "multiple_select":
    case "picture_identification":
    case "fill_blank":
      if (Array.isArray(result.options)) {
        result.options = secureShuffle(
          result.options,
        );
      }

      break;

    case "matching":
      if (Array.isArray(result.rightOptions)) {
        result.rightOptions = secureShuffle(
          result.rightOptions,
        );
      }

      break;

    case "word_ordering":
      if (Array.isArray(result.words)) {
        result.words = secureShuffle(
          result.words,
        );
      }

      break;

    default:
      break;
  }

  return result;
}

// ==========================================
// GENERATE ATTEMPT QUESTIONS
// ==========================================

export async function generateAttemptQuestions(
  env: Env["Bindings"],
  assessmentId: string,
  publicationId: string,
  assessment: AssessmentInput,
): Promise<SelectedQuestion[]> {
  if (assessment.submissionMode === "photo") {
    throw new AttemptValidationError(
      "This assessment requires photo submission.",
      400,
    );
  }

  const pool = await loadPublishedQuestions(
    env,
    assessmentId,
    publicationId,
  );

  if (!pool.length) {
    throw new AttemptValidationError(
      "No published questions found.",
      409,
    );
  }

  let selected =
    assessment.questionMode === "fixed"
      ? selectFixedQuestions(pool, assessment)
      : selectRandomQuestions(pool, assessment);

  const expectedCount =
    assessment.questionMode === "fixed"
      ? assessment.questionIds.length
      : assessment.randomRules.reduce(
          (total, rule) => total + rule.count,
          0,
        );

  const uniqueIds = new Set(
    selected.map((question) => question.questionId),
  );

  if (
    selected.length === 0 ||
    selected.length !== expectedCount ||
    uniqueIds.size !== selected.length ||
    selected.length >
      PUBLISHING_LIMITS.MAX_RANDOM_QUESTIONS
  ) {
    throw new AttemptValidationError(
      "Invalid generated question count.",
      409,
    );
  }

  const totalMarks = selected.reduce(
    (total, question) => total + question.marks,
    0,
  );

  if (totalMarks !== assessment.totalMarks) {
    throw new AttemptValidationError(
      "Generated question marks do not match.",
      409,
    );
  }

  if (assessment.settings.shuffleQuestions) {
    selected = secureShuffle(selected);
  }

  return selected.map((question, index) => ({
    questionId: question.questionId,

    questionVersion: question.questionVersion,

    position: index + 1,

    marks: question.marks,

    content: prepareQuestionContent(
      question.content,
      assessment.settings.shuffleOptions,
    ),
  }));
}
