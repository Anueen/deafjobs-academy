import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  getStudentAssessments,
} from "../services/studentAssessmentService";

export default function useStudentAssessments() {
  const [assessments, setAssessments] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [revision, setRevision] =
    useState(0);

  const refresh = useCallback(() => {
    setRevision((previous) => previous + 1);
  }, []);

  useEffect(() => {
    const controller =
      new AbortController();

    let active = true;

    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        const result =
          await getStudentAssessments({
            signal: controller.signal,
          });

        if (active) {
          setAssessments(
            result.assessments ?? [],
          );
        }
      } catch (error) {
        if (
          active &&
          !controller.signal.aborted
        ) {
          setError(
            error.response?.data?.message ||
              "Unable to load assessments.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      active = false;

      controller.abort();
    };
  }, [revision]);

  return {
    assessments,
    loading,
    error,
    refresh,
  };
}
