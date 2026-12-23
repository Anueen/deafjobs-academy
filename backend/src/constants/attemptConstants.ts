export const ATTEMPT_STATUSES = [
  "in_progress",
  "submitted",
  "auto_submitted",
  "graded",
] as const;

export type AttemptStatus =
  (typeof ATTEMPT_STATUSES)[number];

export const ATTEMPT_LIMITS = {
  MAX_QUESTIONS: 100,

  MAX_ATTEMPTS: 10,

  MAX_RESPONSE_LENGTH: 20000,

  MAX_RESPONSE_ITEMS: 100,

  MAX_RESPONSE_BYTES: 64 * 1024,

  MAX_DURATION_MINUTES: 300,
} as const;

export const ATTEMPT_TRANSITIONS = {
  in_progress: [
    "submitted",
    "auto_submitted",
  ],

  submitted: ["graded"],

  auto_submitted: ["graded"],

  graded: [],
} as const;

export function canTransitionAttempt(
  currentStatus: AttemptStatus,
  nextStatus: AttemptStatus,
): boolean {
  const allowedStatuses: readonly string[] =
    ATTEMPT_TRANSITIONS[currentStatus] ?? [];

  return allowedStatuses.includes(nextStatus);
}
