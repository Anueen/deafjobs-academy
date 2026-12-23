import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  saveAssessmentResponse,
} from "../services/studentAssessmentService";

export default function useAttemptAutosave(
  attemptId,
) {
  const [responses, setResponses] = useState({});

  const [saveStatus, setSaveStatus] =
    useState("saved");

  const [saveError, setSaveError] =
    useState("");

  const [answeredCount, setAnsweredCount] =
    useState(0);

  const revisionsRef = useRef({});

  const pendingRef = useRef(new Map());

  const versionRef = useRef(1);

  const timerRef = useRef(null);

  const runningRef = useRef(null);

  const stoppedRef = useRef(false);

  const initialize = useCallback((attempt) => {
    const values = {};

    const revisions = {};

    for (const item of attempt.responses || []) {
      values[item.questionId] = item.response;

      revisions[item.questionId] =
        item.revision;
    }

    clearTimeout(timerRef.current);

    pendingRef.current.clear();

    revisionsRef.current = revisions;

    versionRef.current = attempt.version;

    stoppedRef.current = false;

    setResponses(values);

    setAnsweredCount(
      attempt.answeredCount || 0,
    );

    setSaveStatus("saved");

    setSaveError("");
  }, []);

  const flush = useCallback(async () => {
    clearTimeout(timerRef.current);

    if (runningRef.current) {
      return runningRef.current;
    }

    if (stoppedRef.current) {
      return false;
    }

    const run = async () => {
      if (!pendingRef.current.size) {
        return true;
      }

      setSaveStatus("saving");

      setSaveError("");

      while (pendingRef.current.size > 0) {
        const [questionId, response] =
          pendingRef.current.entries().next().value;

        try {
          const result =
            await saveAssessmentResponse(
              attemptId,

              questionId,

              response,

              revisionsRef.current[
                questionId
              ] || 0,
            );

          revisionsRef.current[questionId] =
            result.revision;

          versionRef.current = result.version;

          setAnsweredCount(
            result.answeredCount,
          );

          // Do not remove a newer answer
          // entered while saving.

          if (
            pendingRef.current.get(questionId) ===
            response
          ) {
            pendingRef.current.delete(
              questionId,
            );
          }
        } catch (error) {
          setSaveStatus("error");

          setSaveError(
            error.response?.data?.message ||
              "Unable to save answer. Please retry.",
          );

          return false;
        }
      }

      setSaveStatus("saved");

      return true;
    };

    const promise = run();

    runningRef.current = promise;

    try {
      return await promise;
    } finally {
      runningRef.current = null;
    }
  }, [attemptId]);

  const updateResponse = useCallback(
    (questionId, response) => {
      if (stoppedRef.current) {
        return;
      }

      const value = structuredClone(
        response ?? null,
      );

      setResponses((previous) => ({
        ...previous,
        [questionId]: value,
      }));

      pendingRef.current.set(
        questionId,
        value,
      );

      setSaveStatus("pending");

      clearTimeout(timerRef.current);

      timerRef.current = setTimeout(() => {
        void flush();
      }, 700);
    },
    [flush],
  );

  const stop = useCallback(() => {
    stoppedRef.current = true;

    clearTimeout(timerRef.current);
  }, []);

  const resume = useCallback(() => {
    stoppedRef.current = false;
  }, []);

  const getVersion = useCallback(
    () => versionRef.current,
    [],
  );

  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (
        pendingRef.current.size ||
        runningRef.current
      ) {
        event.preventDefault();

        event.returnValue = "";
      }
    };

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload,
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload,
      );
    };
  }, []);

  return {
    responses,
    answeredCount,
    saveStatus,
    saveError,
    initialize,
    updateResponse,
    flush,
    stop,
    resume,
    getVersion,
  };
}
