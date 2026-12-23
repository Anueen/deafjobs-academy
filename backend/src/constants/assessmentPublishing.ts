export const PUBLISHING_LIMITS = {
  MAX_FIXED_QUESTIONS: 100,
  MAX_RANDOM_QUESTIONS: 100,
  MAX_RANDOM_POOL_SIZE: 150,
  MAX_AUDIENCE_STUDENTS: 1000,
  MAX_TOTAL_MARKS: 1000,
  MAX_COMMIT_WRITES: 400,
} as const;

export const ASSESSMENT_TRANSITIONS = {
  draft: ["published"],

  published: ["closed"],

  closed: ["archived"],

  archived: [],
} as const;

export type PublishingStatus = keyof typeof ASSESSMENT_TRANSITIONS;

export function canTransitionAssessment(
  currentStatus: PublishingStatus,
  nextStatus: PublishingStatus,
): boolean {
  const allowedStatuses: readonly string[] = ASSESSMENT_TRANSITIONS[currentStatus] ?? [];

  return allowedStatuses.includes(nextStatus);
}
