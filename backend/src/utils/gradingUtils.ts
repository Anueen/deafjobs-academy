import type {
  ResultOutcome,
} from "../constants/grading";
import type {
  QuestionGrade,
  GradingSummary,
} from "../types/grading";

export function roundMarks(value: number) {
  if (!Number.isFinite(value)) {
    throw new Error("Invalid marks value.");
  }

  return Math.round(
    (value + Number.EPSILON) * 100
  ) / 100;
}

export function validateMarks(
  obtainedMarks: number,
  maxMarks: number
) {
  return (
    Number.isFinite(obtainedMarks) &&
    Number.isFinite(maxMarks) &&
    maxMarks >= 0 &&
    obtainedMarks >= 0 &&
    obtainedMarks <= maxMarks
  );
}

export function calculatePartialMarks(
  correctCount: number,
  totalCount: number,
  maxMarks: number
) {
  if (
    !Number.isInteger(correctCount) ||
    !Number.isInteger(totalCount) ||
    totalCount <= 0 ||
    correctCount < 0 ||
    correctCount > totalCount ||
    !Number.isFinite(maxMarks) ||
    maxMarks < 0
  ) {
    throw new Error(
      "Invalid partial grading values."
    );
  }

  return roundMarks(
    (correctCount / totalCount) * maxMarks
  );
}

export function calculatePercentage(
  obtainedMarks: number,
  totalMarks: number
) {
  if (
    totalMarks <= 0 ||
    !validateMarks(obtainedMarks, totalMarks)
  ) {
    throw new Error(
      "Invalid result marks."
    );
  }

  return roundMarks(
    (obtainedMarks / totalMarks) * 100
  );
}

export function calculateOutcome(
  obtainedMarks: number,
  passingMarks: number
): ResultOutcome {
  if (
    !Number.isFinite(obtainedMarks) ||
    !Number.isFinite(passingMarks) ||
    obtainedMarks < 0 ||
    passingMarks < 0
  ) {
    throw new Error(
      "Invalid passing marks."
    );
  }

  return obtainedMarks >= passingMarks
    ? "pass"
    : "fail";
}

export function normalizeAnswer(
  value: unknown
): string {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function matchesAnswer(
  response: unknown,
  expected: unknown
) {
  if (
    typeof response !== "string" ||
    typeof expected !== "string"
  ) {
    return false;
  }

  const normalizedResponse =
    normalizeAnswer(response);

  const normalizedExpected =
    normalizeAnswer(expected);

  return (
    normalizedResponse.length > 0 &&
    normalizedResponse === normalizedExpected
  );
}
export function calculateGradingSummary(
  grades: QuestionGrade[],
  totalMarks: number,
  passingMarks: number
): GradingSummary {
  if (
    grades.length === 0 ||
    grades.length > 100 ||
    !Number.isFinite(totalMarks) ||
    totalMarks <= 0 ||
    totalMarks > 1000 ||
    !validateMarks(passingMarks, totalMarks)
  ) {
    throw new Error(
      "Invalid grading summary."
    );
  }

  const questionIds = new Set<string>();

  for (const grade of grades) {
    if (questionIds.has(grade.questionId)) {
      throw new Error(
        "Duplicate question grade."
      );
    }

    questionIds.add(grade.questionId);

    if (
      !Number.isFinite(grade.maxMarks) ||
      grade.maxMarks <= 0 ||
      grade.maxMarks > 100
    ) {
      throw new Error(
        "Invalid maximum question marks."
      );
    }

    if (
      grade.graded !==
      (grade.obtainedMarks !== null)
    ) {
      throw new Error(
        "Invalid question grading status."
      );
    }

    if (
      grade.obtainedMarks !== null &&
      !validateMarks(
        grade.obtainedMarks,
        grade.maxMarks
      )
    ) {
      throw new Error(
        "Invalid obtained question marks."
      );
    }
  }

  const calculatedTotal = roundMarks(
    grades.reduce(
      (sum, grade) =>
        sum + grade.maxMarks,
      0
    )
  );

  if (calculatedTotal !== totalMarks) {
    throw new Error(
      "Assessment total marks mismatch."
    );
  }

  const automaticGrades = grades.filter(
    (grade) =>
      grade.gradingMode === "automatic"
  );

  const manualGrades = grades.filter(
    (grade) =>
      grade.gradingMode === "manual"
  );

  const gradedQuestions = grades.filter(
    (grade) => grade.graded
  );

  const pendingQuestions = grades.filter(
    (grade) => !grade.graded
  );

  const automaticMarks = roundMarks(
    automaticGrades.reduce(
      (sum, grade) =>
        sum + (grade.obtainedMarks ?? 0),
      0
    )
  );

  const manualMarks = roundMarks(
    manualGrades.reduce(
      (sum, grade) =>
        sum + (grade.obtainedMarks ?? 0),
      0
    )
  );

  const completed =
    pendingQuestions.length === 0;

  const obtainedMarks = completed
    ? roundMarks(
        automaticMarks + manualMarks
      )
    : null;

  return {
    questionCount: grades.length,

    automaticQuestionCount:
      automaticGrades.length,

    manualQuestionCount:
      manualGrades.length,

    gradedQuestionCount:
      gradedQuestions.length,

    pendingQuestionCount:
      pendingQuestions.length,

    automaticMarks,
    manualMarks,
    obtainedMarks,

    totalMarks,
    passingMarks,

    percentage:
      obtainedMarks !== null
        ? calculatePercentage(
            obtainedMarks,
            totalMarks
          )
        : null,

    outcome:
      obtainedMarks !== null
        ? calculateOutcome(
            obtainedMarks,
            passingMarks
          )
        : null,

    gradingStatus: completed
      ? "graded"
      : "manual_review",
  };
}
