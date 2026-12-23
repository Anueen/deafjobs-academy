import { useEffect, useState } from "react";

export default function useAttemptTimer(expiresAt, serverOffset = 0) {
  const [remaining, setRemaining] = useState(null);

  useEffect(() => {
    if (!expiresAt) {
      setRemaining(null);
      return;
    }

    const deadline = Date.parse(expiresAt);

    if (!Number.isFinite(deadline)) {
      setRemaining(null);
      return;
    }

    const updateTimer = () => {
      const serverNow = Date.now() + serverOffset;

      const seconds = Math.max(0, Math.ceil((deadline - serverNow) / 1000));

      setRemaining(seconds);
    };

    updateTimer();

    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, serverOffset]);

  return remaining;
}

export function formatRemainingTime(seconds) {
  if (seconds === null) {
    return "--:--";
  }

  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor((seconds % 3600) / 60);

  const remainingSeconds = seconds % 60;

  const pad = (value) => String(value).padStart(2, "0");

  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(remainingSeconds)}`
    : `${pad(minutes)}:${pad(remainingSeconds)}`;
}
