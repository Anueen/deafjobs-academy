export const GRADING_STATUSES = [
  "pending",
  "manual_review",
  "graded",
] as const;

export const RESULT_STATUSES = [
  "unpublished",
  "published",
] as const;

export const RESULT_OUTCOMES = [
  "pass",
  "fail",
] as const;

export const AUTOMATIC_QUESTION_TYPES = [
  "mcq",
  "multiple_select",
  "fill_blank",
  "true_false",
  "matching",
  "word_conversion",
  "picture_identification",
  "word_ordering",
] as const;

export const MANUAL_QUESTION_TYPES = [
  "short_answer",
  "sentence_correction",
  "paragraph",
  "picture_description",
] as const;

export const GRADING_LIMITS = {
  MAX_QUESTIONS: 100,
  MAX_QUESTION_MARKS: 100,
  MAX_TOTAL_MARKS: 1000,
  MAX_FEEDBACK_LENGTH: 2000,
  MAX_REMARKS_LENGTH: 3000,
  DECIMAL_PLACES: 2,
} as const;

export type GradingStatus =
  (typeof GRADING_STATUSES)[number];

export type ResultStatus =
  (typeof RESULT_STATUSES)[number];

export type ResultOutcome =
  (typeof RESULT_OUTCOMES)[number];

export type AutomaticQuestionType =
  (typeof AUTOMATIC_QUESTION_TYPES)[number];

export type ManualQuestionType =
  (typeof MANUAL_QUESTION_TYPES)[number];
