export class AttemptValidationError extends Error {
  constructor(
    message: string,

    public status: 400 | 403 | 404 | 409 = 400,
  ) {
    super(message);

    this.name = "AttemptValidationError";
  }
}

// ==========================================
// DETERMINISTIC ATTEMPT COUNTER ID
// ==========================================

export async function createAttemptCounterId(
  assessmentId: string,
  publicationId: string,
  studentUid: string,
): Promise<string> {
  const value = JSON.stringify([assessmentId, publicationId, studentUid]);

  const buffer = new TextEncoder().encode(value);

  const hash = await crypto.subtle.digest("SHA-256", buffer);

  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// ==========================================
// CALCULATE ATTEMPT DEADLINE
// ==========================================

export function calculateAttemptExpiry(
  startedAt: Date,

  assessmentEndAt: string,

  durationMinutes: number | null,
): Date {
  const startTime = startedAt.getTime();

  const assessmentDeadline = Date.parse(assessmentEndAt);

  if (!Number.isFinite(startTime) || !Number.isFinite(assessmentDeadline)) {
    throw new AttemptValidationError("Invalid assessment schedule.");
  }

  if (assessmentDeadline <= startTime) {
    throw new AttemptValidationError("The assessment deadline has passed.", 409);
  }

  if (durationMinutes === null) {
    return new Date(assessmentDeadline);
  }

  if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 300) {
    throw new AttemptValidationError("Invalid assessment duration.");
  }

  const timerDeadline = startTime + durationMinutes * 60 * 1000;

  return new Date(Math.min(timerDeadline, assessmentDeadline));
}

// ==========================================
// CHECK ATTEMPT EXPIRATION
// ==========================================

export function isAttemptExpired(
  expiresAt: string | Date,

  now = Date.now(),
): boolean {
  const expiry = expiresAt instanceof Date ? expiresAt.getTime() : Date.parse(expiresAt);

  if (!Number.isFinite(expiry)) {
    throw new AttemptValidationError("Invalid attempt deadline.");
  }

  return now >= expiry;
}

// ==========================================
// SECURE RANDOM INTEGER
// ==========================================

export function secureRandomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > 2 ** 32) {
    throw new Error("Invalid random number range.");
  }

  const range = 2 ** 32;

  const limit = range - (range % maxExclusive);

  const values = new Uint32Array(1);

  do {
    crypto.getRandomValues(values);
  } while (values[0] >= limit);

  return values[0] % maxExclusive;
}

// ==========================================
// FISHER-YATES SHUFFLE
// ==========================================

export function secureShuffle<T>(items: readonly T[]): T[] {
  const result = [...items];

  for (let index = result.length - 1; index > 0; index--) {
    const randomIndex = secureRandomInt(index + 1);

    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }

  return result;
}
