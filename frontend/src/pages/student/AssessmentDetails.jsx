import { useEffect, useRef, useState } from "react";

import { Link, useParams, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Trophy,
  Target,
  FileQuestion,
  CalendarDays,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  BookOpen,
  CheckCircle2,
  Camera,
  Repeat,
  PlayCircle,
  LockKeyhole,
  Archive,
  RotateCcw,
  Send,
  ChevronDown,
} from "lucide-react";

import {
  getStudentAssessmentById,
  startAssessmentAttempt,
} from "../../services/studentAssessmentService";

import HomeworkSubmission from "../../components/student/HomeworkSubmission";

import { STUDENT_ASSESSMENT_TYPES, formatAssessmentDate } from "../../constants/studentAssessment";

import { getAssessmentStatus, getResultStatusLabel } from "../../utils/studentAssessmentStatus";

/* THEMES */

const THEMES = {
  assignment: {
    background: "bg-indigo-50",
    border: "border-indigo-100",
    text: "text-indigo-700",
    icon: "bg-indigo-600 text-white",
    button: "bg-indigo-600 hover:bg-indigo-700",
  },

  homework: {
    background: "bg-orange-50",
    border: "border-orange-100",
    text: "text-orange-700",
    icon: "bg-orange-600 text-white",
    button: "bg-orange-600 hover:bg-orange-700",
  },

  test: {
    background: "bg-cyan-50",
    border: "border-cyan-100",
    text: "text-cyan-700",
    icon: "bg-cyan-700 text-white",
    button: "bg-cyan-700 hover:bg-cyan-800",
  },

  exam: {
    background: "bg-purple-50",
    border: "border-purple-100",
    text: "text-purple-700",
    icon: "bg-purple-600 text-white",
    button: "bg-purple-600 hover:bg-purple-700",
  },
};

/* STATUS */

const STATUS = {
  available: {
    label: "Pending",
    icon: PlayCircle,
    color: "bg-indigo-100 text-indigo-700",
  },

  in_progress: {
    label: "In Progress",
    icon: Clock,
    color: "bg-amber-100 text-amber-800",
  },

  completed: {
    label: "Completed",
    icon: CheckCircle2,
    color: "bg-green-100 text-green-700",
  },

  awaiting_submission: {
    label: "Awaiting Submission",
    icon: Send,
    color: "bg-amber-100 text-amber-800",
  },

  upcoming: {
    label: "Upcoming",
    icon: LockKeyhole,
    color: "bg-blue-100 text-blue-700",
  },

  missed: {
    label: "Missed",
    icon: AlertCircle,
    color: "bg-red-100 text-red-700",
  },

  expired: {
    label: "Time Over",
    icon: Clock,
    color: "bg-slate-100 text-slate-600",
  },

  closed: {
    label: "Closed",
    icon: Archive,
    color: "bg-slate-100 text-slate-600",
  },
};

/* COMPACT STAT CARD */

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
      <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${color}`}>
        <Icon size={19} strokeWidth={1.8} />
      </div>

      <div className="min-w-0">
        <p className="break-words text-sm font-bold text-slate-900 sm:text-base">{value}</p>

        <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">{label}</p>
      </div>
    </div>
  );
}

/* DEFAULT INSTRUCTIONS */

function getDefaultInstructions(assessment) {
  if (assessment.submissionMode === "photo") {
    return (
      "Complete your work in your notebook. " + "Take clear photos of every page and submit them."
    );
  }

  if (["test", "exam"].includes(assessment.type)) {
    return (
      "Read every question carefully. " + "Complete your answers and submit before the timer ends."
    );
  }

  return "Read each question carefully. " + "Complete your answers before submitting.";
}

/* PAGE WRAPPER */

export default function AssessmentDetails() {
  const { id } = useParams();

  return <AssessmentDetailsContent key={id} id={id} />;
}

/* MAIN PAGE */

function AssessmentDetailsContent({ id }) {
  const navigate = useNavigate();

  const startingRef = useRef(false);

  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");

  /* LOAD ASSESSMENT */

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function loadAssessment() {
      setLoading(true);
      setError("");
      setStartError("");

      try {
        const result = await getStudentAssessmentById(id, {
          signal: controller.signal,
        });

        if (active) {
          setAssessment(result.assessment);
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setError(error.response?.data?.message || "Unable to load assessment.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAssessment();

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, revision]);

  /* REFRESH */

  const refresh = () => {
    if (startingRef.current) return;

    setRevision((value) => value + 1);
  };

  /* START OR RESUME ATTEMPT */

  const handleStartAttempt = async () => {
    if (
      startingRef.current ||
      !assessment ||
      assessment.submissionMode === "photo" ||
      assessment.availability !== "available"
    ) {
      return;
    }

    const resumeAllowed = assessment.canResume === true && Boolean(assessment.activeAttemptId);

    const startAllowed = assessment.canStart === true;

    if (!resumeAllowed && !startAllowed) {
      return;
    }

    startingRef.current = true;

    setStarting(true);
    setStartError("");

    try {
      if (resumeAllowed) {
        navigate(`/student/attempts/${assessment.activeAttemptId}`);

        return;
      }

      const result = await startAssessmentAttempt(assessment.id);

      if (!result.attempt?.id) {
        throw new Error("Invalid attempt response.");
      }

      navigate(`/student/attempts/${result.attempt.id}`);
    } catch (error) {
      setStartError(error.response?.data?.message || error.message || "Unable to open assessment.");
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  };

  /* LOADING */

  if (loading) {
    return (
      <div
        role="status"
        className="flex min-h-48 items-center justify-center gap-2 text-sm text-slate-500"
      >
        <LoaderCircle size={24} className="animate-spin text-indigo-600" />
        Loading your task...
      </div>
    );
  }

  /* ERROR */

  if (error || !assessment) {
    return (
      <div className="mx-auto max-w-5xl space-y-3">
        <Link
          to="/student/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-start gap-3 text-red-700">
            <AlertCircle size={22} className="shrink-0" />

            <p className="text-sm font-medium">{error || "Task not found."}</p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-red-700"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  /* ASSESSMENT INFORMATION */

  const config = STUDENT_ASSESSMENT_TYPES[assessment.type] || STUDENT_ASSESSMENT_TYPES.assignment;

  const theme = THEMES[assessment.type] || THEMES.assignment;

  const currentStatus = getAssessmentStatus(assessment);

  const status = STATUS[currentStatus] || STATUS.closed;

  const Icon = config.icon;
  const StatusIcon = status.icon;

  const settings = assessment.settings || {};

  const label = assessment.type === "exam" ? "Exam" : config.label;

  const plural = assessment.type === "exam" ? "Exams" : config.plural;

  const isPhoto = assessment.submissionMode === "photo";

  const isCompleted = currentStatus === "completed";

  const isUpcoming = currentStatus === "upcoming";

  const isAwaitingSubmission = currentStatus === "awaiting_submission";

  const maxAttempts = settings.maxAttempts ?? 1;

  const attemptsUsed = assessment.attemptsUsed ?? 0;

  const attemptsRemaining = assessment.attemptsRemaining ?? 0;

  const canStart = assessment.canStart === true && assessment.availability === "available";

  const canResume =
    assessment.canResume === true &&
    assessment.availability === "available" &&
    Boolean(assessment.activeAttemptId);

  const canViewResult = assessment.canViewResult === true;

  const resultButtonLabel =
    assessment.resultStatus === "published" ? "View Results" : "View Previous Results";

  const instructions = assessment.instructions?.trim() || getDefaultInstructions(assessment);

  /* COMPACT STATISTICS */

  const stats = [
    {
      icon: isPhoto ? Camera : FileQuestion,
      label: isPhoto ? "Submission" : "Questions",
      value: isPhoto ? "Photo" : (assessment.questionCount ?? "—"),
      color: "bg-indigo-50 text-indigo-600",
    },

    {
      icon: Trophy,
      label: "Total Marks",
      value: assessment.totalMarks ?? "—",
      color: "bg-amber-50 text-amber-700",
    },

    {
      icon: Target,
      label: "Pass Marks",
      value: assessment.passingMarks ?? "—",
      color: "bg-green-50 text-green-700",
    },

    {
      icon: Repeat,
      label: "Attempts Used",
      value: `${attemptsUsed}/${maxAttempts}`,
      color: "bg-purple-50 text-purple-600",
    },

    {
      icon: Clock,
      label: "Duration",
      value: settings.durationMinutes ? `${settings.durationMinutes} min` : "No timer",
      color: "bg-cyan-50 text-cyan-700",
    },
  ];

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-4 pb-5">
      {/* BACK AND REFRESH */}

      <div className="flex items-center justify-between gap-3">
        <Link
          to={config.path}
          className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
        >
          <ArrowLeft size={18} />
          Back to {plural}
        </Link>

        <button
          type="button"
          onClick={refresh}
          disabled={starting}
          aria-label="Refresh assessment"
          className="flex size-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      {/* COMPACT HEADER */}

      <header
        className={`rounded-2xl border p-4 ${
          isCompleted ? "border-green-200 bg-green-50" : `${theme.background} ${theme.border}`
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${
              isCompleted ? "bg-green-600 text-white" : theme.icon
            }`}
          >
            {isCompleted ? <CheckCircle2 size={26} /> : <Icon size={26} />}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={`text-xs font-semibold ${isCompleted ? "text-green-700" : theme.text}`}>
                {label}
              </p>

              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${status.color}`}
              >
                <StatusIcon size={13} />

                {status.label}
              </span>
            </div>

            <h1 className="mt-1 break-words text-xl font-bold text-slate-900 sm:text-2xl">
              {assessment.title}
            </h1>

            {assessment.description?.trim() && (
              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                {assessment.description}
              </p>
            )}
          </div>
        </div>
      </header>

      {/* SMALL STATISTICS */}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      {/* COMPACT SCHEDULE */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <CalendarDays size={18} className="shrink-0 text-orange-600" />

          <p className="text-xs text-slate-600">
            <span className="font-semibold">{isUpcoming ? "Opens:" : "Deadline:"}</span>{" "}
            {formatAssessmentDate(isUpcoming ? assessment.startAt : assessment.endAt)}
          </p>
        </div>

        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          {attemptsRemaining} {attemptsRemaining === 1 ? "attempt" : "attempts"} remaining
        </span>
      </div>

      {/* MAIN TWO-COLUMN LAYOUT */}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        {/* LEFT: INSTRUCTIONS */}

        <div className="min-w-0 space-y-3">
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2">
              <BookOpen size={20} className={theme.text} />

              <h2 className="text-sm font-bold text-slate-900">Teacher's Instructions</h2>
            </div>

            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
              {instructions}
            </p>
          </section>

          {/* COLLAPSIBLE ADDITIONAL INFORMATION */}

          <details className="group rounded-xl border border-slate-200 bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3 text-xs font-semibold text-slate-600 [&::-webkit-details-marker]:hidden">
              Assessment Information
              <ChevronDown size={17} className="transition-transform group-open:rotate-180" />
            </summary>

            <div className="space-y-3 border-t border-slate-100 p-3 text-xs text-slate-600">
              <div>
                <p className="font-semibold text-slate-800">Opens on</p>

                <p className="mt-1">{formatAssessmentDate(assessment.startAt)}</p>
              </div>

              <div>
                <p className="font-semibold text-slate-800">Submitted Attempts</p>

                <p className="mt-1">{assessment.submittedAttempts ?? 0}</p>
              </div>

              {!isPhoto && (
                <div>
                  <p className="font-semibold text-slate-800">Instant Feedback</p>

                  <p className="mt-1">{settings.instantFeedback ? "Enabled" : "Not available"}</p>
                </div>
              )}
            </div>
          </details>

          {/* IMPORTANT RULES */}

          {settings.antiCheating && !isPhoto && !isCompleted && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <ShieldCheck size={21} className="shrink-0 text-amber-600" />

              <div>
                <h3 className="text-xs font-bold text-amber-900">Important Rules</h3>

                <p className="mt-1 text-xs leading-5 text-amber-800">
                  Stay on the assessment page. Changing tabs may show a warning.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: ASSESSMENT ACTION */}

        <section className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          {/* START ERROR */}

          {startError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700"
            >
              <AlertCircle size={18} className="shrink-0" />

              <p>{startError}</p>
            </div>
          )}

          {/* COMPLETED STATUS */}

          {isCompleted && !isPhoto && (
            <div className="space-y-3 rounded-xl border border-green-200 bg-green-50 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={28} className="shrink-0 text-green-600" />

                <div className="min-w-0">
                  <h2 className="font-bold text-green-900">Task Completed!</h2>

                  <p className="mt-1 text-xs leading-5 text-green-700">
                    Your {label.toLowerCase()} has been successfully submitted.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2.5 text-xs">
                <span className="text-slate-500">Result Status</span>

                <span className="font-semibold text-green-700">
                  {getResultStatusLabel(assessment)}
                </span>
              </div>

              {canViewResult ? (
                <Link
                  to="/student/results"
                  className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white hover:bg-green-700"
                >
                  <Trophy size={18} />

                  {resultButtonLabel}

                  <ArrowRight size={17} />
                </Link>
              ) : (
                <p className="text-xs leading-5 text-green-700">
                  Your result will appear when your teacher publishes it.
                </p>
              )}

              {!isPhoto && canStart && (
                <button
                  type="button"
                  disabled={starting}
                  onClick={handleStartAttempt}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                >
                  {starting ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <RotateCcw size={18} />
                  )}
                  Try Again ({attemptsRemaining})
                </button>
              )}

              {!canStart && !canResume && (
                <p className="text-center text-xs text-green-700">No new attempt available.</p>
              )}
            </div>
          )}

          {/* HOMEWORK PHOTO SUBMISSION */}

          {isPhoto ? (
            <HomeworkSubmission key={assessment.id} assessment={assessment} onSubmitted={refresh} />
          ) : isAwaitingSubmission ? (
            /* AWAITING SUBMISSION */

            <div className="space-y-3 rounded-xl bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <AlertCircle size={24} className="shrink-0 text-amber-600" />

                <div>
                  <h2 className="text-sm font-bold text-amber-900">Awaiting Submission</h2>

                  <p className="mt-1 text-xs leading-5 text-amber-800">
                    Your previous attempt needs to be finalized.
                  </p>
                </div>
              </div>

              {assessment.activeAttemptId && (
                <Link
                  to={`/student/attempts/${assessment.activeAttemptId}`}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-3 text-sm font-semibold text-white hover:bg-amber-700"
                >
                  Check Submission
                  <ArrowRight size={18} />
                </Link>
              )}

              <button
                type="button"
                onClick={refresh}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-amber-800"
              >
                <RefreshCw size={16} />
                Refresh Status
              </button>
            </div>
          ) : canResume || (!isCompleted && canStart) ? (
            /* START OR CONTINUE */

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${theme.background} ${theme.text}`}
                >
                  {canResume ? <Clock size={24} /> : <PlayCircle size={24} />}
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    {canResume ? "Continue your task" : "Ready to begin?"}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    {canResume
                      ? "Your saved answers will be loaded."
                      : "Read the instructions before starting."}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                {canResume
                  ? "Continue your existing attempt."
                  : `You have ${attemptsRemaining} ${
                      attemptsRemaining === 1 ? "attempt" : "attempts"
                    } remaining.`}
              </div>

              <button
                type="button"
                disabled={starting}
                onClick={handleStartAttempt}
                className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white disabled:opacity-50 ${theme.button}`}
              >
                {starting ? (
                  <>
                    <LoaderCircle size={20} className="animate-spin" />
                    Opening...
                  </>
                ) : (
                  <>
                    {canResume ? "Continue" : "Start"} {label}
                    <ArrowRight size={19} />
                  </>
                )}
              </button>
            </div>
          ) : !isCompleted ? (
            /* UNAVAILABLE */

            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
              {isUpcoming ? (
                <LockKeyhole size={24} className="shrink-0 text-blue-600" />
              ) : (
                <Archive size={24} className="shrink-0 text-slate-500" />
              )}

              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  {isUpcoming
                    ? "Coming Soon"
                    : currentStatus === "missed"
                      ? "Task Missed"
                      : assessment.availability === "available"
                        ? "No Attempt Available"
                        : "Task Ended"}
                </h2>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {isUpcoming
                    ? `Opens on ${formatAssessmentDate(assessment.startAt)}`
                    : "You cannot start a new attempt."}
                </p>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
