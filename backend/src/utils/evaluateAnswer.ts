import {
  AUTOMATIC_QUESTION_TYPES,
  MANUAL_QUESTION_TYPES,
  GRADING_LIMITS,
} from "../constants/grading";

import {
  calculatePartialMarks,
  matchesAnswer,
} from "./gradingUtils";

import type {
  QuestionGrade,
} from "../types/grading";

type Question = {
  id: string;
  type: string;
  marks: number;
  gradingMode: "automatic" | "manual";
};

type Answer = Record<string, unknown>;

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isStringArray(
  value: unknown
): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) => typeof item === "string"
    )
  );
}

function equalArrays(
  first: string[],
  second: string[]
) {
  return (
    first.length === second.length &&
    first.every(
      (value, index) =>
        value === second[index]
    )
  );
}

function equalSets(
  first: string[],
  second: string[]
) {
  if (
    new Set(first).size !== first.length ||
    new Set(second).size !== second.length
  ) {
    return false;
  }

  return equalArrays(
    [...first].sort(),
    [...second].sort()
  );
}

function requireStringArray(
  value: unknown
): string[] {
  if (
    !isStringArray(value) ||
    value.length === 0 ||
    value.some(
      (item) => !item.trim()
    )
  ) {
    throw new Error(
      "Invalid answer key array."
    );
  }

  return value;
}

function requireRecordArray(
  value: unknown
): Record<string, unknown>[] {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every(isRecord)
  ) {
    throw new Error(
      "Invalid answer key records."
    );
  }

  return value;
}

export function evaluateAnswer(
  question: Question,
  answer: Answer,
  response: unknown
): QuestionGrade {
  const marks = question.marks;

  if (
    !Number.isInteger(marks) ||
    marks <= 0 ||
    marks > GRADING_LIMITS.MAX_QUESTION_MARKS
  ) {
    throw new Error(
      "Invalid question marks."
    );
  }

  if (answer.type !== question.type) {
    throw new Error(
      "Question and answer type mismatch."
    );
  }

  const isManual = MANUAL_QUESTION_TYPES.some(
    (type) => type === question.type
  );

  const isAutomatic =
    AUTOMATIC_QUESTION_TYPES.some(
      (type) => type === question.type
    );

  if (
    !isManual &&
    !isAutomatic
  ) {
    throw new Error(
      "Unsupported question type."
    );
  }

  if (
    question.gradingMode !==
    (isManual ? "manual" : "automatic")
  ) {
    throw new Error(
      "Invalid question grading mode."
    );
  }

  // Manual questions require teacher review.

  if (isManual) {
    return {
      questionId: question.id,
      gradingMode: "manual",
      maxMarks: marks,
      obtainedMarks: null,
      isCorrect: null,
      feedback: "",
      graded: false,
    };
  }

  let correct = 0;
  let total = 1;

  switch (question.type) {

    // MCQ AND PICTURE IDENTIFICATION

    case "mcq":
    case "picture_identification": {
      if (
        typeof answer.correctAnswer !== "string" ||
        !answer.correctAnswer.trim()
      ) {
        throw new Error(
          "Invalid correct option."
        );
      }

      correct =
        typeof response === "string" &&
        response === answer.correctAnswer
          ? 1
          : 0;

      break;
    }

    // TRUE OR FALSE

    case "true_false": {
      if (
        typeof answer.correctAnswer !== "boolean"
      ) {
        throw new Error(
          "Invalid true/false answer."
        );
      }

      correct =
        typeof response === "boolean" &&
        response === answer.correctAnswer
          ? 1
          : 0;

      break;
    }

    // MULTIPLE SELECT

    case "multiple_select": {
      const expected = requireStringArray(
        answer.correctAnswers
      );

      if (
        new Set(expected).size !== expected.length
      ) {
        throw new Error(
          "Duplicate correct options."
        );
      }

      correct =
        isStringArray(response) &&
        equalSets(response, expected)
          ? 1
          : 0;

      break;
    }

    // FILL IN THE BLANK

    case "fill_blank": {
      const expected = requireStringArray(
        answer.correctAnswers
      );

      total = expected.length;

      if (
        Array.isArray(response) &&
        response.length <= total
      ) {
        correct = expected.filter(
          (item, index) =>
            matchesAnswer(
              response[index],
              item
            )
        ).length;
      }

      break;
    }

    // MATCHING

    case "matching": {
      const pairs = requireRecordArray(
        answer.correctPairs
      );

      const usedLeftIds = new Set<string>();

      total = pairs.length;

      for (const pair of pairs) {
        if (
          typeof pair.leftId !== "string" ||
          typeof pair.rightId !== "string" ||
          !pair.leftId.trim() ||
          !pair.rightId.trim() ||
          usedLeftIds.has(pair.leftId)
        ) {
          throw new Error(
            "Invalid matching answer key."
          );
        }

        usedLeftIds.add(pair.leftId);

        if (
          isRecord(response) &&
          Object.hasOwn(response, pair.leftId) &&
          response[pair.leftId] === pair.rightId
        ) {
          correct++;
        }
      }

      break;
    }

    // WORD CONVERSION

    case "word_conversion": {
      const expected = requireRecordArray(
        answer.correctAnswers
      );

      const usedWordIds = new Set<string>();

      total = expected.length;

      for (const item of expected) {
        if (
          typeof item.wordId !== "string" ||
          !item.wordId.trim() ||
          usedWordIds.has(item.wordId)
        ) {
          throw new Error(
            "Invalid word conversion key."
          );
        }

        usedWordIds.add(item.wordId);

        const accepted = requireStringArray(
          item.answers
        );

        if (
          isRecord(response) &&
          Object.hasOwn(response, item.wordId) &&
          accepted.some((value) =>
            matchesAnswer(
              response[item.wordId as string],
              value
            )
          )
        ) {
          correct++;
        }
      }

      break;
    }

    // WORD ORDERING

    case "word_ordering": {
      const expected = requireStringArray(
        answer.correctOrder
      );

      if (
        new Set(expected).size !== expected.length
      ) {
        throw new Error(
          "Invalid word ordering key."
        );
      }

      correct =
        isStringArray(response) &&
        equalArrays(response, expected)
          ? 1
          : 0;

      break;
    }

    default:
      throw new Error(
        "Unsupported automatic question type."
      );
  }

  return {
    questionId: question.id,
    gradingMode: "automatic",

    maxMarks: marks,

    obtainedMarks: calculatePartialMarks(
      correct,
      total,
      marks
    ),

    isCorrect: correct === total,

    feedback: "",

    graded: true,
  };
}
