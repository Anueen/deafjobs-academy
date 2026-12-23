import { useEffect, useState } from "react";

import {
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  CalendarDays,
  BookOpen,
  Layers,
  ArrowLeft,
} from "lucide-react";

import {
  getHomeworkSubmissions,
  submitPhotoHomework,
} from "../../services/homeworkService";

import HomeworkPhotoUpload from "./HomeworkPhotoUpload";
import HomeworkSuccess from "./HomeworkSuccess";

export default function HomeworkSubmission({
  assessment,
}) {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [showUpload, setShowUpload] = useState(false);

  const assessmentId = assessment.id;

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function loadSubmissions() {
      setLoading(true);
      setError("");

      try {
        const result = await getHomeworkSubmissions(
          assessmentId,
          {
            signal: controller.signal,
          },
        );

        if (!active) return;

        setSubmissions(result.submissions || []);
        setShowUpload(false);
      } catch (error) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setError(
          error.response?.data?.message ||
            "Unable to load homework.",
        );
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

  const latestSubmission = submissions[0] || null;

  const attemptsUsed =
    latestSubmission?.attemptNumber || 0;

  const maxAttempts =
    assessment.settings?.maxAttempts ?? 1;

  const available =
    assessment.availability === "available";

  const canSubmit =
    available && attemptsUsed < maxAttempts;

  const handleSubmit = async (photos) => {
    const result = await submitPhotoHomework(
      assessmentId,
      photos,
    );

    setSubmissions((previous) => [
      result.submission,
      ...previous,
    ]);

    setShowUpload(false);
  };

  if (loading) {
    return (
      <div
        role="status"
        className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-orange-50 p-10"
      >
        <LoaderCircle
          size={32}
          className="animate-spin text-orange-600"
        />

        <p className="text-sm font-medium text-orange-700">
          Loading homework...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="space-y-4 rounded-2xl border border-red-200 bg-red-50 p-5"
      >
        <div className="flex items-start gap-3 text-red-700">
          <AlertCircle
            size={24}
            className="shrink-0"
          />

          <div>
            <h3 className="font-bold">
              Unable to load homework
            </h3>

            <p className="mt-1 text-sm">
              {error}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setRetry((value) => value + 1)
          }
          className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700"
        >
          <RefreshCw size={17} />
          Try Again
        </button>
      </div>
    );
  }

  if (
    latestSubmission &&
    (!showUpload || !canSubmit)
  ) {
    return (
      <HomeworkSuccess
        submission={latestSubmission}
        canSubmitAgain={canSubmit}
        onSubmitAgain={() => setShowUpload(true)}
      />
    );
  }

  if (!canSubmit) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
          <CalendarDays size={30} />
        </div>

        <h3 className="mt-4 text-lg font-bold text-amber-900">
          Submission Unavailable
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-amber-800">
          {available
            ? "You have used all your homework attempts."
            : assessment.availability === "upcoming"
              ? "Homework has not opened yet. Please come back later."
              : "Homework is no longer available for submission."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* HOMEWORK HEADER */}

      <div className="rounded-2xl border border-orange-100 bg-linear-to-br from-orange-50 to-amber-50 p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-orange-600 sm:size-16">
            <BookOpen size={30} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-extrabold text-orange-950 sm:text-2xl">
              Upload Homework
            </h2>

            <p className="mt-1 text-sm leading-relaxed text-orange-700">
              Complete your work and upload photos
              of your notebook.
            </p>

            <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-bold text-orange-700">
              <Layers size={16} />

              Attempt {attemptsUsed + 1} of{" "}
              {maxAttempts}
            </div>
          </div>
        </div>
      </div>

      {latestSubmission && showUpload && (
        <button
          type="button"
          onClick={() => setShowUpload(false)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-orange-700 hover:text-orange-900"
        >
          <ArrowLeft size={18} />

          Back to Previous Submission
        </button>
      )}

      <HomeworkPhotoUpload
        assessment={assessment}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
