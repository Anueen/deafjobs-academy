import { useEffect, useRef, useState } from "react";

import {
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  CalendarDays,
  Camera,
  ArrowLeft,
} from "lucide-react";

import { getHomeworkSubmissions, submitPhotoHomework } from "../../services/homeworkService";

import HomeworkPhotoUpload from "./HomeworkPhotoUpload";
import HomeworkSuccess from "./HomeworkSuccess";

export default function HomeworkSubmission({ assessment, onSubmitted }) {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [showUpload, setShowUpload] = useState(false);

  const submittingRef = useRef(false);

  const assessmentId = assessment.id;

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function loadSubmissions() {
      setLoading(true);
      setError("");

      try {
        const result = await getHomeworkSubmissions(assessmentId, {
          signal: controller.signal,
        });

        if (!active) return;

        setSubmissions(result.submissions || []);
        setShowUpload(false);
      } catch (error) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setError(error.response?.data?.message || "Unable to load homework.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSubmissions();

    return () => {
      active = false;
      controller.abort();
    };
  }, [assessmentId, retry]);

  /* SUBMISSION INFORMATION */

  const latestSubmission = submissions.reduce(
    (latest, submission) =>
      !latest || submission.attemptNumber > latest.attemptNumber ? submission : latest,
    null,
  );

  const attemptsUsed = Math.max(assessment.attemptsUsed ?? 0, latestSubmission?.attemptNumber ?? 0);

  const maxAttempts = assessment.settings?.maxAttempts ?? 1;

  const attemptsRemaining = Math.max(0, maxAttempts - attemptsUsed);

  const available = assessment.availability === "available";

  const canSubmit = available && assessment.canStart === true && attemptsRemaining > 0;

  /* SUBMIT HOMEWORK */

  const handleSubmit = async (photos) => {
    if (submittingRef.current) {
      throw new Error("Homework submission is already in progress.");
    }

    if (!canSubmit) {
      throw new Error("No homework attempt is available.");
    }

    submittingRef.current = true;

    try {
      const result = await submitPhotoHomework(assessmentId, photos);

      setSubmissions((previous) => [result.submission, ...previous]);

      setShowUpload(false);
    } finally {
      submittingRef.current = false;
    }

    onSubmitted?.();
  };

  /* LOADING */

  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500"
      >
        <LoaderCircle size={21} className="animate-spin text-orange-600" />
        Loading homework...
      </div>
    );
  }

  /* ERROR */

  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4">
        <div className="flex items-start gap-3 text-red-700">
          <AlertCircle size={21} className="shrink-0" />

          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold">Unable to load homework</h3>

            <p className="mt-1 text-xs leading-5">{error}</p>

            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-red-700"
            >
              <RefreshCw size={15} />
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* PREVIOUS SUBMISSION */

  if (latestSubmission && (!showUpload || !canSubmit)) {
    return (
      <HomeworkSuccess
        submission={latestSubmission}
        canSubmitAgain={canSubmit}
        onSubmitAgain={() => setShowUpload(true)}
      />
    );
  }

  /* SUBMISSION UNAVAILABLE */

  if (!canSubmit) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <CalendarDays size={23} className="mt-0.5 shrink-0 text-amber-600" />

        <div>
          <h3 className="text-sm font-bold text-amber-900">Submission Unavailable</h3>

          <p className="mt-1 text-sm leading-5 text-amber-700">
            {assessment.availability === "upcoming"
              ? "Homework has not opened yet."
              : !available
                ? "The submission period has ended."
                : attemptsRemaining === 0
                  ? "You have used all your homework attempts."
                  : "No new attempt is currently available."}
          </p>
        </div>
      </div>
    );
  }

  /* COMPACT UPLOAD SECTION */

  return (
    <div className="min-w-0 space-y-3">
      {latestSubmission && showUpload && (
        <button
          type="button"
          onClick={() => setShowUpload(false)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-orange-700 hover:text-orange-900"
        >
          <ArrowLeft size={16} />
          Previous Submission
        </button>
      )}

      {/* SMALL HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
            <Camera size={21} />
          </div>

          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">Upload Homework</h2>

            <p className="mt-0.5 text-xs text-slate-500">Add clear photos of your notebook.</p>
          </div>
        </div>

        <span className="rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700">
          Attempt {attemptsUsed + 1}/{maxAttempts}
        </span>
      </div>

      {/* PHOTO UPLOAD */}

      <HomeworkPhotoUpload assessment={assessment} onSubmit={handleSubmit} />
    </div>
  );
}
