export const QUESTION_TYPES = [
  "mcq",
  "multiple_select",
  "fill_blank",
  "true_false",
  "matching",
  "word_conversion",
  "picture_identification",
  "word_ordering",
  "short_answer",
  "sentence_correction",
  "paragraph",
  "picture_description",
] as const;

export const QUESTION_DIFFICULTIES = ["easy", "medium", "hard"] as const;

export const GRADING_MODES = ["automatic", "manual"] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export type QuestionDifficulty = (typeof QUESTION_DIFFICULTIES)[number];

export type GradingMode = (typeof GRADING_MODES)[number];
