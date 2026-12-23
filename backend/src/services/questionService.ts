import type { QuestionInput } from "../validators/questionSchema";

import type { FirestoreFields } from "./firestoreAdmin";
import type { Env } from "../types/env";
import { batchGetDocuments } from "./firestoreAdmin";
import { questionSchema } from "../validators/questionSchema";

import { decodeFirestoreDocument, type FirestoreDocument } from "../utils/firestoreDecoder";
import type { GradingMode } from "../constants/questionTypes";

export const prepareQuestionDocuments = (
  data: QuestionInput,
  questionId: string,
  teacherUid: string,
) => {
  const now = new Date();

  let gradingMode: GradingMode = "automatic";

  const question: FirestoreFields = {
    levelId: data.levelId,
    topicId: data.topicId,
    type: data.type,

    instruction: data.instruction,
    question: data.question,
    imageUrl: data.imageUrl,

    difficulty: data.difficulty,
    marks: data.marks,
    active: data.active,

    version: 1,

    createdBy: teacherUid,
    createdAt: now,
    updatedAt: now,
  };

  const answer: FirestoreFields = {
    questionId,
    type: data.type,

    explanation: data.explanation,

    version: 1,

    createdAt: now,
    updatedAt: now,
  };

  switch (data.type) {
    // 1. SINGLE CHOICE
    case "mcq":
      question.options = data.options;
      answer.correctAnswer = data.correctAnswer;
      break;

    // 2. MULTIPLE SELECTION
    case "multiple_select":
      question.options = data.options;
      answer.correctAnswers = data.correctAnswers;
      break;

    // 3. FILL IN THE BLANKS
    case "fill_blank":
      question.sequence = data.sequence;
      question.options = data.options ?? [];

      answer.correctAnswers = data.correctAnswers;
      break;

    // 4. TRUE OR FALSE
    case "true_false":
      answer.correctAnswer = data.correctAnswer;
      break;

    // 5. MATCHING
    case "matching":
      question.leftOptions = data.leftOptions;
      question.rightOptions = data.rightOptions;

      answer.correctPairs = data.correctPairs;
      break;

    // 6. WORD CONVERSION
    case "word_conversion":
      question.words = data.words;
      answer.correctAnswers = data.correctAnswers;
      break;

    // 7. PICTURE IDENTIFICATION
    case "picture_identification":
      question.options = data.options;
      answer.correctAnswer = data.correctAnswer;
      break;

    // 8. WORD ORDERING
    case "word_ordering":
      question.words = data.words;
      answer.correctOrder = data.correctOrder;
      break;

    // 9. SHORT ANSWER
    case "short_answer":
      gradingMode = "manual";
      answer.modelAnswer = data.modelAnswer;
      break;

    // 10. SENTENCE CORRECTION
    case "sentence_correction":
      gradingMode = "manual";
      answer.modelAnswer = data.modelAnswer;
      break;

    // 11. PARAGRAPH WRITING
    case "paragraph":
      gradingMode = "manual";

      question.minWords = data.minWords;
      question.maxWords = data.maxWords;

      answer.modelAnswer = data.modelAnswer;
      break;

    // 12. PICTURE DESCRIPTION
    case "picture_description":
      gradingMode = "manual";
      answer.modelAnswer = data.modelAnswer;
      break;
  }

  question.gradingMode = gradingMode;

  return {
    question,
    answer,
  };
};

/* QUESTION EXPORT ERROR */

export class QuestionExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuestionExportError";
  }
}

/* EXPORT QUESTIONS WITH PRIVATE ANSWERS */

export async function exportQuestionDocuments(
  env: Env["Bindings"],
  questionIds: string[],
): Promise<QuestionInput[]> {
  const ids = [...new Set(questionIds)];

  if (ids.length === 0 || ids.length > 100) {
    throw new QuestionExportError("Export between 1 and 100 questions per request");
  }

  /* FETCH BOTH COLLECTIONS */

  const [questionDocuments, answerDocuments] = await Promise.all([
    batchGetDocuments<FirestoreDocument>(env, "questions", ids),

    batchGetDocuments<FirestoreDocument>(env, "questionAnswers", ids),
  ]);

  /* DECODE FIRESTORE DOCUMENTS */

  const questionMap = new Map(
    questionDocuments.map(decodeFirestoreDocument).map((question) => [question.id, question]),
  );

  const answerMap = new Map(
    answerDocuments.map(decodeFirestoreDocument).map((answer) => [answer.id, answer]),
  );

  /* PREPARE EXPORT PAYLOAD */

  const exportedQuestions: QuestionInput[] = [];

  for (const id of ids) {
    const question = questionMap.get(id);
    const answer = answerMap.get(id);

    if (!question || !answer) {
      throw new QuestionExportError(`Question or answer key not found: ${id}`);
    }

    if (
      question.type !== answer.type ||
      question.version !== answer.version ||
      answer.questionId !== id
    ) {
      throw new QuestionExportError(`Question and answer key mismatch: ${id}`);
    }

    const base = {
      levelId: question.levelId,
      topicId: question.topicId,
      type: question.type,

      instruction: question.instruction,
      question: question.question ?? "",
      imageUrl: question.imageUrl ?? null,

      difficulty: question.difficulty,
      marks: question.marks,
      active: question.active,

      explanation: answer.explanation ?? "",
    };

    let payload: Record<string, unknown>;

    switch (question.type) {
      /* SINGLE CHOICE */

      case "mcq":
      case "picture_identification":
        payload = {
          ...base,
          options: question.options,
          correctAnswer: answer.correctAnswer,
        };
        break;

      /* MULTIPLE SELECTION */

      case "multiple_select":
        payload = {
          ...base,
          options: question.options,
          correctAnswers: answer.correctAnswers,
        };
        break;

      /* FILL IN THE BLANKS */

      case "fill_blank":
        payload = {
          ...base,
          sequence: question.sequence,
          options: question.options ?? [],
          correctAnswers: answer.correctAnswers,
        };
        break;

      /* TRUE OR FALSE */

      case "true_false":
        payload = {
          ...base,
          correctAnswer: answer.correctAnswer,
        };
        break;

      /* MATCHING */

      case "matching":
        payload = {
          ...base,
          leftOptions: question.leftOptions,
          rightOptions: question.rightOptions,
          correctPairs: answer.correctPairs,
        };
        break;

      /* WORD CONVERSION */

      case "word_conversion":
        payload = {
          ...base,
          words: question.words,
          correctAnswers: answer.correctAnswers,
        };
        break;

      /* WORD ORDERING */

      case "word_ordering":
        payload = {
          ...base,
          words: question.words,
          correctOrder: answer.correctOrder,
        };
        break;

      /* PARAGRAPH */

      case "paragraph":
        payload = {
          ...base,
          minWords: question.minWords,
          maxWords: question.maxWords,
          modelAnswer: answer.modelAnswer ?? "",
        };
        break;

      /* MANUAL QUESTIONS */

      case "short_answer":
      case "sentence_correction":
      case "picture_description":
        payload = {
          ...base,
          modelAnswer: answer.modelAnswer ?? "",
        };
        break;

      default:
        throw new QuestionExportError(`Unsupported question type: ${id}`);
    }

    /* VALIDATE EXPORT FORMAT */

    const result = questionSchema.safeParse(payload);

    if (!result.success) {
      throw new QuestionExportError(`Invalid stored question data: ${id}`);
    }

    exportedQuestions.push(result.data);
  }

  return exportedQuestions;
}
