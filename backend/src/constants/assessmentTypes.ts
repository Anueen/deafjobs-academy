export const ASSESSMENT_TYPES = [
  "assignment",
  "homework",
  "test",
  "exam",
] as const;

export const ASSESSMENT_STATUSES = [
  "draft",
  "published",
  "closed",
  "archived",
] as const;

export const QUESTION_MODES = [
  "fixed",
  "random",
] as const;

export const AUDIENCE_TYPES = [
  "all",
  "batches",
  "students",
] as const;

export const ATTEMPT_STATUSES = [
  "in_progress",
  "submitted",
  "auto_submitted",
  "graded",
] as const;

export const SUBMISSION_MODES = [
  "online",
  "photo",
] as const;

export type AssessmentType =
  (typeof ASSESSMENT_TYPES)[number];

export type AssessmentStatus =
  (typeof ASSESSMENT_STATUSES)[number];

export type QuestionMode =
  (typeof QUESTION_MODES)[number];

export type AudienceType =
  (typeof AUDIENCE_TYPES)[number];

export type AttemptStatus =
  (typeof ATTEMPT_STATUSES)[number];

export type SubmissionMode =
  (typeof SUBMISSION_MODES)[number];
