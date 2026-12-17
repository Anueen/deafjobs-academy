import type { QuestionInput } from "../validators/questionSchema";

import type { FirestoreFields } from "./firestoreAdmin";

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
