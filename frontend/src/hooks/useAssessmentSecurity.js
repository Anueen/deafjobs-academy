import { useCallback, useEffect, useRef, useState } from "react";

import { SECURITY_EVENTS, SECURITY_MESSAGES, SECURITY_CONFIG } from "../constants/security";

export default function useAssessmentSecurity({ enabled = false, onEvent } = {}) {
  const [violationCount, setViolationCount] = useState(0);
  const [warning, setWarning] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const lastEventAt = useRef({});
  const enteredFullscreen = useRef(false);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const fullscreenSupported =
    typeof document !== "undefined" &&
    Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);

  const reportEvent = useCallback(
    (eventType, metadata = {}) => {
      if (!enabled) return;

      const now = Date.now();
      const previous = lastEventAt.current[eventType] || 0;

      if (now - previous < SECURITY_CONFIG.EVENT_COOLDOWN_MS) {
        return;
      }

      lastEventAt.current[eventType] = now;

      const event = {
        eventType,
        metadata,
      };

      if (eventType !== SECURITY_EVENTS.WINDOW_BLUR) {
        setViolationCount((count) => count + 1);

        setWarning({
          eventType,
          message: SECURITY_MESSAGES[eventType],
        });
      }

      onEventRef.current?.(event);
    },
    [enabled],
  );

  const requestFullscreen = useCallback(async () => {
    if (!enabled || !fullscreenSupported) return false;

    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }

      return Boolean(document.fullscreenElement);
    } catch {
      return false;
    }
  }, [enabled, fullscreenSupported]);

  const exitFullscreen = useCallback(async () => {
    enteredFullscreen.current = false;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may already be closed.
    }
  }, []);

  const dismissWarning = useCallback(() => {
    setWarning(null);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    enteredFullscreen.current = Boolean(document.fullscreenElement);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        reportEvent(SECURITY_EVENTS.TAB_HIDDEN);
      }
    };

    const handleWindowBlur = () => {
      reportEvent(SECURITY_EVENTS.WINDOW_BLUR);
    };

    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);

      setIsFullscreen(active);

      if (active) {
        enteredFullscreen.current = true;
        return;
      }

      if (enteredFullscreen.current) {
        enteredFullscreen.current = false;

        reportEvent(SECURITY_EVENTS.FULLSCREEN_EXIT);
      }
    };

    setIsFullscreen(Boolean(document.fullscreenElement));

    document.addEventListener("visibilitychange", handleVisibilityChange);

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    window.addEventListener("blur", handleWindowBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);

      document.removeEventListener("fullscreenchange", handleFullscreenChange);

      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [enabled, reportEvent]);

  return {
    violationCount,
    warning,
    isFullscreen,
    fullscreenSupported,
    flaggedForReview: violationCount >= SECURITY_CONFIG.REVIEW_THRESHOLD,
    requestFullscreen,
    exitFullscreen,
    dismissWarning,
    reportEvent,
  };
}
