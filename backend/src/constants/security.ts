export const SECURITY_EVENT_TYPES = [
  "tab_hidden",
  "window_blur",
  "fullscreen_exit",
  "copy_attempt",
  "paste_attempt",
  "cut_attempt",
  "context_menu",
] as const;

export type SecurityEventType =
  (typeof SECURITY_EVENT_TYPES)[number];

export const SECURITY_SEVERITIES = [
  "low",
  "medium",
  "high",
] as const;

export type SecuritySeverity =
  (typeof SECURITY_SEVERITIES)[number];

export const SECURITY_EVENT_SEVERITY: Record<
  SecurityEventType,
  SecuritySeverity
> = {
  tab_hidden: "medium",
  window_blur: "low",
  fullscreen_exit: "medium",
  copy_attempt: "medium",
  paste_attempt: "medium",
  cut_attempt: "low",
  context_menu: "low",
};

export const SECURITY_LIMITS = {
  WARNING_THRESHOLD: 1,
  STRONG_WARNING_THRESHOLD: 2,
  REVIEW_THRESHOLD: 3,

  MAX_EVENTS_PER_ATTEMPT: 100,
  MAX_EVENTS_PER_REQUEST: 10,

  EVENT_COOLDOWN_MS: 3000,
  MAX_METADATA_LENGTH: 500,

  RETENTION_DAYS: 90,
} as const;
