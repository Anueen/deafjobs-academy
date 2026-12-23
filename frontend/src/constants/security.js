export const SECURITY_EVENTS = {
  TAB_HIDDEN: "tab_hidden",
  WINDOW_BLUR: "window_blur",
  FULLSCREEN_EXIT: "fullscreen_exit",
  COPY_ATTEMPT: "copy_attempt",
  PASTE_ATTEMPT: "paste_attempt",
  CUT_ATTEMPT: "cut_attempt",
  CONTEXT_MENU: "context_menu",
};

export const SECURITY_MESSAGES = {
  tab_hidden:
    "Please stay on the assessment screen.",

  window_blur:
    "Please return to the assessment window.",

  fullscreen_exit:
    "Please return to fullscreen mode.",

  copy_attempt:
    "Copying is restricted during this assessment.",

  paste_attempt:
    "Pasting is restricted during this assessment.",

  cut_attempt:
    "Cutting text is restricted during this assessment.",

  context_menu:
    "Right-click is restricted during this assessment.",
};

export const SECURITY_CONFIG = {
  WARNING_THRESHOLD: 1,
  STRONG_WARNING_THRESHOLD: 2,
  REVIEW_THRESHOLD: 3,

  EVENT_COOLDOWN_MS: 3000,
  MAX_PENDING_EVENTS: 100,
  MAX_EVENTS_PER_REQUEST: 10,
};
