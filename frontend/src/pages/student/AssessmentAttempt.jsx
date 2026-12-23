import { useCallback, useEffect, useRef, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  LoaderCircle,
  Clock,
  CloudCheck,
  CloudUpload,
  AlertCircle,
  ClipboardList,
  CheckCircle2,
  Send,
  RefreshCw,
} from "lucide-react";

import {
  getAssessmentAttempt,
  submitAssessmentAttempt,
} from "../../services/studentAssessmentService";

import QuestionRenderer from "../../components/assessment/QuestionRenderer";

import SubmitAttemptModal from "../../components/student/SubmitAttemptModal";

import AttemptSuccess from "../../components/student/AttemptSuccess";

import useAttemptAutosave from "../../hooks/useAttemptAutosave";

import useAssessmentSecurity from "../../hooks/useAssessmentSecurity";

import SecurityWarning from "../../components/assessment/SecurityWarning";

import useAttemptTimer, { formatRemainingTime } from "../../hooks/useAttemptTimer";

function hasAnswer(value) {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === "boolean") {
    return true;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.some(hasAnswer);
  }

  if (typeof value === "object") {
    return Object.values(value).some(hasAnswer);
  }

  return false;
}

const TYPE_LABELS = {
  assignment: "Assignment",
  homework: "Homework",
  test: "Test",
  exam: "Examination",
};

export default function AssessmentAttempt() {
  const { id } = useParams();

  return <AttemptSession key={id} id={id} />;
}

function AttemptSession({ id }) {
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [currentIndex, setCurrentIndex] = useState(0);

  const [serverOffset, setServerOffset] = useState(0);

  const [showSubmit, setShowSubmit] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [submitError, setSubmitError] = useState("");

  const submittingRef = useRef(false);

  const autoSubmitRef = useRef(false);

  const {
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
  } = useAttemptAutosave(id);

  const remaining = useAttemptTimer(
    attempt?.status === "in_progress" ? attempt.expiresAt : null,

    serverOffset,
  );

  const expired = remaining !== null && remaining <= 0;

  const securityEnabled =
    attempt?.status === "in_progress" &&
    attempt?.antiCheating === true &&
    ["test", "exam"].includes(attempt?.type) &&
    !expired &&
    !submitting;

  const security = useAssessmentSecurity({
    enabled: securityEnabled,
  });

  useEffect(() => {
    if (["submitted", "auto_submitted", "graded"].includes(attempt?.status)) {
      void security.exitFullscreen();
    }
  }, [attempt?.status, security.exitFullscreen]);

  // ========================================
  // LOAD ATTEMPT
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    const loadAttempt = async () => {
      setLoading(true);

      setError("");

      try {
        const result = await getAssessmentAttempt(id, {
          signal: controller.signal,
        });

        if (!active) {
          return;
        }

        const serverTime = Date.parse(result.serverTime);

        if (Number.isFinite(serverTime)) {
          setServerOffset(serverTime - Date.now());
        }

        setAttempt(result.attempt);

        initialize(result.attempt);
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setError(error.response?.data?.message || "Unable to load assessment.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadAttempt();

    return () => {
      active = false;

      controller.abort();
    };
  }, [id, initialize]);

  // ========================================
  // FINAL SUBMISSION
  // ========================================

  const handleSubmit = useCallback(
    async (automatic = false) => {
      if (submittingRef.current || !attempt || attempt.status !== "in_progress") {
        return;
      }

      submittingRef.current = true;

      setSubmitting(true);

      setSubmitError("");

      let success = false;

      try {
        // Wait for pending answers before
        // manual submission.

        const saved = await flush();

        if (!saved && !automatic) {
          throw new Error("Some answers are not saved. Please retry saving before submitting.");
        }

        stop();

        const result = await submitAssessmentAttempt(id, getVersion());

        setAttempt((previous) => ({
          ...previous,

          status: result.status,

          submittedAt: result.submittedAt,

          answeredCount: result.answeredCount ?? previous.answeredCount,
        }));

        setShowSubmit(false);

        success = true;
      } catch (error) {
        setSubmitError(
          error.response?.data?.message || error.message || "Unable to submit assessment.",
        );

        setShowSubmit(false);
      } finally {
        if (!success) {
          resume();
        }

        submittingRef.current = false;

        setSubmitting(false);
      }
    },
    [attempt, id, flush, stop, resume, getVersion],
  );

  // ========================================
  // AUTOMATIC SUBMISSION
  // ========================================

  useEffect(() => {
    if (attempt?.status !== "in_progress" || !expired || autoSubmitRef.current) {
      return;
    }

    autoSubmitRef.current = true;

    void handleSubmit(true);
  }, [expired, attempt?.status, handleSubmit]);

  // ========================================
  // NAVIGATION
  // ========================================

  const goToQuestion = async (index) => {
    if (submittingRef.current || expired || index < 0 || index >= attempt.questions.length) {
      return;
    }

    setCurrentIndex(index);

    await flush();
  };

  const handleExit = async () => {
    const saved = await flush();

    if (saved || expired) {
      await security.exitFullscreen();

      navigate(`/student/assessments/${attempt.assessmentId}`);
    }
  };

  const openSubmitConfirmation = async () => {
    const saved = await flush();

    if (saved) {
      setShowSubmit(true);
    }
  };

  // ========================================
  // LOADING AND ERROR
  // ========================================

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <LoaderCircle size={36} className="animate-spin text-indigo-600" />
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <button
          type="button"
          onClick={() => navigate("/student/dashboard")}
          className="flex items-center gap-2 text-sm font-medium text-indigo-600"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div role="alert" className="flex gap-3 rounded-xl bg-red-50 p-4 text-red-700">
          <AlertCircle size={20} className="shrink-0" />

          {error || "Attempt not found."}
        </div>
      </div>
    );
  }

  // ========================================
  // SUBMITTED STATE
  // ========================================

  if (["submitted", "auto_submitted", "graded"].includes(attempt.status)) {
    return <AttemptSuccess attempt={attempt} />;
  }

  const questions = attempt.questions || [];

  const currentQuestion = questions[currentIndex];

  if (!currentQuestion) {
    return <div className="rounded-xl bg-red-50 p-4 text-red-700">No questions available.</div>;
  }

  const totalQuestions = questions.length;

  const progress = Math.round((answeredCount / totalQuestions) * 100);

  const typeLabel = TYPE_LABELS[attempt.type] || "Assessment";

  const isFirst = currentIndex === 0;

  const isLast = currentIndex === totalQuestions - 1;

  const disabled = submitting || expired || showSubmit;

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (
    <div className="mx-auto max-w-7xl space-y-4 pb-28 lg:pb-6">
      {/* TOP NAVIGATION */}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={submitting}
          onClick={handleExit}
          className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft size={18} />
          Save & Exit
        </button>

        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
          Attempt {attempt.attemptNumber}
        </span>
      </div>

      {/* HEADER */}

      {/* HEADER */}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 sm:size-14">
              <ClipboardList size={28} strokeWidth={1.8} />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-semibold text-indigo-600">{typeLabel}</p>

              <h1 className="mt-1 break-words text-lg font-bold text-slate-900 sm:text-xl">
                {attempt.title}
              </h1>

              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                {totalQuestions} Questions · {attempt.totalMarks} Marks
              </p>
            </div>
          </div>

          {/* TIMER */}

          <div
            className={`flex items-center gap-3 rounded-xl px-4 py-3 ${
              remaining !== null && remaining <= 60
                ? "bg-red-100 text-red-700"
                : "bg-cyan-50 text-cyan-800"
            }`}
          >
            <Clock size={24} className="shrink-0" />

            <div>
              <p className="text-xs font-medium">
                {attempt.durationMinutes == null ? "Time" : "Time Left"}
              </p>

              <p className="text-lg font-bold tabular-nums">
                {attempt.durationMinutes == null
                  ? "No timer"
                  : remaining === null
                    ? "--:--"
                    : formatRemainingTime(remaining)}
              </p>
            </div>
          </div>
        </div>

        {/* PROGRESS */}

        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-800">
              Question {currentIndex + 1} of {totalQuestions}
            </span>

            <span className="text-sm font-semibold text-green-700">
              {answeredCount} of {totalQuestions} answered
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Questions answered"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-2.5 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300 motion-reduce:transition-none"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>

          <div className="mt-2 flex justify-between text-xs text-slate-500">
            <span>{totalQuestions - answeredCount} unanswered</span>

            <span className="font-semibold text-indigo-600">{progress}% answered</span>
          </div>
        </div>
      </section>

      {/* ASSESSMENT SECURITY */}

      {securityEnabled && (
        <div className="space-y-3">
          <div
            className="flex flex-wrap items-center
      justify-between gap-3 rounded-xl border
      border-indigo-200 bg-indigo-50 p-4"
          >
            <div>
              <p className="text-sm font-semibold text-indigo-800">Stay on this page</p>

              <p className="mt-1 text-xs text-indigo-600">
                Please stay on this page until you finish. Changing tabs may show a warning.
              </p>
            </div>

            {security.fullscreenSupported ? (
              security.isFullscreen ? (
                <span
                  className="rounded-lg bg-green-100
            px-3 py-2 text-xs font-semibold text-green-700"
                >
                  Fullscreen Active
                </span>
              ) : (
                <button
                  type="button"
                  onClick={security.requestFullscreen}
                  className="rounded-lg bg-indigo-600
              px-4 py-2 text-sm font-semibold
              text-white hover:bg-indigo-700"
                >
                  Enable Fullscreen
                </button>
              )
            ) : (
              <span className="text-xs text-slate-500">Fullscreen unavailable on this device.</span>
            )}
          </div>

          <SecurityWarning
            warning={security.warning}
            violationCount={security.violationCount}
            flaggedForReview={security.flaggedForReview}
            fullscreenSupported={security.fullscreenSupported}
            isFullscreen={security.isFullscreen}
            onFullscreen={security.requestFullscreen}
            onDismiss={security.dismissWarning}
          />
        </div>
      )}

      {/* DEADLINE MESSAGE */}

      {expired && (
        <div role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          {submitting
            ? "Time is up. Submitting your saved answers..."
            : "The assessment deadline has passed."}

          {!submitting && (
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className="ml-3 font-semibold underline"
            >
              Finalize Submission
            </button>
          )}
        </div>
      )}

      {/* SAVE ERROR */}

      {saveError && !expired && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{saveError}</span>

          <button
            type="button"
            disabled={submitting}
            onClick={() => flush()}
            className="flex items-center gap-2 rounded-lg bg-red-100 px-3 py-2 font-medium"
          >
            <RefreshCw size={16} />
            Retry Save
          </button>
        </div>
      )}

      {submitError && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {submitError}
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        {/* QUESTION PANEL */}

        <main className="min-w-0 space-y-4">
          <section className="min-h-80 rounded-3xl border border-slate-200 bg-white p-5 sm:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-xl bg-indigo-100 px-4 py-2 text-sm font-bold text-indigo-700">
                  QUESTION {String(currentIndex + 1).padStart(2, "0")}
                </span>

                <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                  {currentQuestion.marks} {currentQuestion.marks === 1 ? "Mark" : "Marks"}
                </span>
              </div>

              {/* SAVE STATUS */}

              <div role="status" className="flex items-center gap-1.5 text-xs font-medium">
                {saveStatus === "saved" ? (
                  <>
                    <CloudCheck size={17} className="text-green-600" />

                    <span className="text-green-600">Saved</span>
                  </>
                ) : saveStatus === "error" ? (
                  <>
                    <AlertCircle size={17} className="text-red-600" />

                    <span className="text-red-600">Not saved</span>
                  </>
                ) : (
                  <>
                    <CloudUpload size={17} className="text-orange-500" />

                    <span className="text-orange-600">
                      {saveStatus === "pending" ? "Unsaved changes" : "Saving..."}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* EXISTING QUESTION RENDERER */}

            <QuestionRenderer
              key={currentQuestion.id}
              question={{
                ...currentQuestion.content,

                id: currentQuestion.id,

                marks: currentQuestion.marks,
              }}
              response={responses[currentQuestion.id] ?? null}
              onChange={(value) => {
                if (!submittingRef.current && !expired && !showSubmit) {
                  updateResponse(currentQuestion.id, value);
                }
              }}
              disabled={disabled}
            />
          </section>

          {/* PREVIOUS / NEXT */}

          <div className="fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t border-slate-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            <button
              type="button"
              disabled={isFirst || disabled}
              onClick={() => goToQuestion(currentIndex - 1)}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-3.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ArrowLeft size={18} />
              Previous
            </button>

            {isLast ? (
              <button
                type="button"
                disabled={disabled}
                onClick={openSubmitConfirmation}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 p-3.5 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
              >
                <CheckCircle2 size={18} />
                Finish
              </button>
            ) : (
              <button
                type="button"
                disabled={disabled}
                onClick={() => goToQuestion(currentIndex + 1)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 p-3.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                Next
                <ArrowRight size={18} />
              </button>
            )}
          </div>
        </main>

        {/* QUESTION NAVIGATOR */}

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">All Questions</h2>

            <p className="mt-1 text-sm text-slate-500">Tap a number to open a question.</p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-green-50 p-3 text-center">
                <p className="text-2xl font-bold text-green-700">{answeredCount}</p>

                <p className="text-xs font-medium text-green-700">Answered</p>
              </div>

              <div className="rounded-xl bg-slate-100 p-3 text-center">
                <p className="text-2xl font-bold text-slate-700">
                  {totalQuestions - answeredCount}
                </p>

                <p className="text-xs font-medium text-slate-600">Unanswered</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {questions.map((question, index) => {
                const current = currentIndex === index;

                const answered = hasAnswer(responses[question.id]);

                return (
                  <button
                    key={question.id}
                    type="button"
                    disabled={disabled}
                    aria-current={current ? "step" : undefined}
                    aria-label={`Question ${index + 1}, ${answered ? "answered" : "not answered"}`}
                    onClick={() => goToQuestion(index)}
                    className={`relative flex aspect-square items-center justify-center rounded-lg border text-sm font-semibold transition ${
                      current
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : answered
                          ? "border-green-200 bg-green-50 text-green-700"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300"
                    }`}
                  >
                    {index + 1}

                    {answered && (
                      <span
                        aria-hidden="true"
                        className={`absolute right-0.5 top-0.5 text-[9px] ${
                          current ? "text-white" : "text-green-700"
                        }`}
                      >
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* LEGEND */}

            <div className="mt-5 space-y-2 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="size-3 rounded bg-indigo-600" />
                Current Question
              </div>

              <div className="flex items-center gap-2">
                <span className="size-3 rounded border border-green-200 bg-green-100" />
                Answered
              </div>

              <div className="flex items-center gap-2">
                <span className="size-3 rounded border border-slate-200 bg-slate-100" />
                Not Answered
              </div>
            </div>
          </section>

          {/* SUBMIT */}

          <button
            type="button"
            disabled={disabled}
            onClick={openSubmitConfirmation}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 p-3.5 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
          >
            {submitting ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={18} />}

            {submitting ? "Submitting..." : `Submit ${typeLabel}`}
          </button>

          <p className="text-center text-xs leading-relaxed text-slate-400">
            Your answers are automatically saved. You can resume an active assessment before its
            deadline.
          </p>
        </aside>
      </div>

      {/* SUBMISSION MODAL */}

      {showSubmit && (
        <SubmitAttemptModal
          questionCount={totalQuestions}
          answeredCount={answeredCount}
          submitting={submitting}
          onClose={() => setShowSubmit(false)}
          onConfirm={() => handleSubmit(false)}
        />
      )}
    </div>
  );
}
