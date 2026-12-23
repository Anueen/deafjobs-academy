import { useEffect, useState } from "react";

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
  Eye,
  Pencil,
  CheckCircle,
  Camera,
  Upload,
  Repeat,
  PlayCircle,
  LockKeyhole,
  Archive,
  ListChecks,
  MessageSquare,
} from "lucide-react";

import {
  getStudentAssessmentById,
  startAssessmentAttempt,
} from "../../services/studentAssessmentService";

import HomeworkSubmission from "../../components/student/HomeworkSubmission";

import { STUDENT_ASSESSMENT_TYPES, formatAssessmentDate } from "../../constants/studentAssessment";

const THEMES = {
  assignment: {
    background: "bg-indigo-50",
    border: "border-indigo-100",
    text: "text-indigo-800",
    icon: "bg-indigo-600 text-white",
    button: "bg-indigo-600 hover:bg-indigo-700",
  },

  homework: {
    background: "bg-orange-50",
    border: "border-orange-100",
    text: "text-orange-800",
    icon: "bg-orange-600 text-white",
    button: "bg-orange-600 hover:bg-orange-700",
  },

  test: {
    background: "bg-cyan-50",
    border: "border-cyan-100",
    text: "text-cyan-800",
    icon: "bg-cyan-700 text-white",
    button: "bg-cyan-700 hover:bg-cyan-800",
  },

  exam: {
    background: "bg-purple-50",
    border: "border-purple-100",
    text: "text-purple-800",
    icon: "bg-purple-600 text-white",
    button: "bg-purple-600 hover:bg-purple-700",
  },
};

const STATUS = {
  available: {
    label: "Open Now",
    icon: PlayCircle,
    color: "bg-green-100 text-green-800",
  },

  upcoming: {
    label: "Coming Soon",
    icon: LockKeyhole,
    color: "bg-blue-100 text-blue-800",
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

function getInstructions(assessment) {
  if (assessment.submissionMode === "photo") {
    return [
      {
        icon: BookOpen,
        text: "Read your teacher's instructions.",
      },
      {
        icon: Pencil,
        text: "Write your answers in your notebook.",
      },
      {
        icon: Camera,
        text: "Take clear photos of your work.",
      },
      {
        icon: Upload,
        text: "Upload and submit your photos.",
      },
    ];
  }

  if (["test", "exam"].includes(assessment.type)) {
    return [
      {
        icon: Clock,
        text: "Check the time limit before starting.",
      },
      {
        icon: Eye,
        text: "Read each question carefully.",
      },
      {
        icon: Pencil,
        text: "Choose or write your answer.",
      },
      {
        icon: CheckCircle,
        text: "Submit before the time ends.",
      },
    ];
  }

  return [
    {
      icon: Eye,
      text: "Read each question.",
    },
    {
      icon: Pencil,
      text: "Choose or write your answer.",
    },
    {
      icon: ArrowRight,
      text: "Go to the next question.",
    },
    {
      icon: CheckCircle,
      text: "Submit your answers.",
    },
  ];
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div
      className={`min-w-0 rounded-2xl p-4
        sm:p-5 ${color}`}
    >
      <Icon size={25} strokeWidth={1.8} />

      <p className="mt-3 break-words text-xl font-bold sm:text-2xl">{value}</p>

      <p className="mt-1 text-xs font-medium sm:text-sm">{label}</p>
    </div>
  );
}

function InstructionStep({ icon: Icon, text, number, theme }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex size-12 shrink-0
          items-center justify-center rounded-xl
          ${theme.background} ${theme.text}`}
      >
        <Icon size={24} strokeWidth={1.8} />
      </div>

      <div className="flex min-w-0 items-start gap-2">
        <span className="font-bold text-slate-400">{number}.</span>

        <p className="text-sm font-medium leading-6 text-slate-700">{text}</p>
      </div>
    </div>
  );
}

export default function AssessmentDetails() {
  const { id } = useParams();

  return <AssessmentDetailsContent key={id} id={id} />;
}

function AssessmentDetailsContent({ id }) {
  const navigate = useNavigate();

  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");

  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    const fetchData = async () => {
      setLoading(true);
      setError("");
      setStartError("");
      setAssessment(null);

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
    };

    fetchData();

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, revision]);

  const handleStartAttempt = async () => {
    if (
      starting ||
      !assessment ||
      assessment.availability !== "available" ||
      assessment.submissionMode === "photo"
    ) {
      return;
    }

    setStarting(true);
    setStartError("");

    try {
      const result = await startAssessmentAttempt(assessment.id);

      navigate(`/student/attempts/${result.attempt.id}`);
    } catch (error) {
      setStartError(error.response?.data?.message || "Unable to start assessment.");
    } finally {
      setStarting(false);
    }
  };

  const refresh = () => {
    if (starting) return;

    setRevision((value) => value + 1);
  };

  /* LOADING */

  if (loading) {
    return (
      <div
        role="status"
        className="flex min-h-64 flex-col
          items-center justify-center gap-3"
      >
        <LoaderCircle size={34} className="animate-spin text-indigo-600" />

        <p className="text-sm text-slate-500">Loading your task...</p>
      </div>
    );
  }

  /* ERROR */

  if (error || !assessment) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          to="/student/dashboard"
          className="inline-flex items-center gap-2
            text-sm font-semibold text-indigo-600"
        >
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        <div
          role="alert"
          className="rounded-2xl border border-red-200
            bg-red-50 p-5 text-red-700"
        >
          <div className="flex items-center gap-3">
            <AlertCircle size={23} />

            <p className="font-medium">{error || "Task not found."}</p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="mt-4 rounded-xl bg-red-100
              px-5 py-3 text-sm font-semibold"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const config = STUDENT_ASSESSMENT_TYPES[assessment.type] || STUDENT_ASSESSMENT_TYPES.assignment;

  const theme = THEMES[assessment.type] || THEMES.assignment;

  const status = STATUS[assessment.availability] || STATUS.closed;

  const Icon = config.icon;
  const StatusIcon = status.icon;

  const isPhoto = assessment.submissionMode === "photo";

  const isAvailable = assessment.availability === "available";

  const isUpcoming = assessment.availability === "upcoming";

  const settings = assessment.settings || {};

  const label = assessment.type === "exam" ? "Exam" : config.label;

  const plural = assessment.type === "exam" ? "Exams" : config.plural;

  const instructions = getInstructions(assessment);

  const stats = [
    {
      label: isPhoto ? "Submission" : "Questions",
      value: isPhoto ? "Photo" : (assessment.questionCount ?? "—"),
      icon: isPhoto ? Camera : FileQuestion,
      color: "bg-indigo-50 text-indigo-700",
    },

    {
      label: "Total Marks",
      value: assessment.totalMarks ?? "—",
      icon: Trophy,
      color: "bg-amber-50 text-amber-800",
    },

    {
      label: "Pass Marks",
      value: assessment.passingMarks ?? "—",
      icon: Target,
      color: "bg-green-50 text-green-700",
    },

    {
      label: "Time",
      value: settings.durationMinutes ? `${settings.durationMinutes} min` : "No timer",
      icon: Clock,
      color: "bg-cyan-50 text-cyan-800",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-6">
      {/* BACK AND REFRESH */}

      <div className="flex items-center justify-between gap-3">
        <Link
          to={config.path}
          className="inline-flex min-h-11 items-center
            gap-2 rounded-xl px-2 text-sm font-semibold
            text-indigo-600 hover:bg-indigo-50"
        >
          <ArrowLeft size={20} />
          Back to {plural}
        </Link>

        <button
          type="button"
          onClick={refresh}
          disabled={starting}
          aria-label="Refresh task"
          className="flex size-11 shrink-0 items-center
            justify-center rounded-xl border
            border-slate-200 bg-white text-slate-600
            hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw size={19} />
        </button>
      </div>

      {/* HEADER */}

      <section
        className={`rounded-3xl border p-5
          sm:p-7 ${theme.background} ${theme.border}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div
            className={`flex size-16 items-center
              justify-center rounded-2xl ${theme.icon}`}
          >
            <Icon size={34} strokeWidth={1.8} />
          </div>

          <span
            className={`inline-flex items-center gap-2
              rounded-xl px-3 py-2 text-xs
              font-semibold ${status.color}`}
          >
            <StatusIcon size={17} />

            {status.label}
          </span>
        </div>

        <p className={`mt-4 text-sm font-semibold ${theme.text}`}>{label}</p>

        <h1 className="mt-1 break-words text-2xl font-bold text-slate-900 sm:text-3xl">
          {assessment.title}
        </h1>

        {assessment.description && (
          <p
            className="mt-3 whitespace-pre-wrap
              break-words text-sm leading-7 text-slate-600"
          >
            {assessment.description}
          </p>
        )}
      </section>

      {/* INFORMATION CARDS */}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      {/* TWO COLUMN CONTENT */}

      <div
        className="grid items-start gap-5
          xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      >
        {/* LEFT COLUMN */}

        <div className="min-w-0 space-y-5">
          {/* VISUAL INSTRUCTIONS */}

          <section
            className="rounded-2xl border
              border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex items-center gap-3">
              <ListChecks size={25} className={theme.text} />

              <h2 className="text-lg font-bold text-slate-900">How to do this task</h2>
            </div>

            <div className="mt-5 space-y-4">
              {instructions.map((instruction, index) => (
                <InstructionStep key={index} {...instruction} number={index + 1} theme={theme} />
              ))}
            </div>
          </section>

          {/* TEACHER INSTRUCTIONS */}

          <section
            className="rounded-2xl border
              border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex items-center gap-3">
              <BookOpen size={24} className={theme.text} />

              <h2 className="text-lg font-bold text-slate-900">Teacher's Instructions</h2>
            </div>

            <div
              className={`mt-4 rounded-xl p-4
                ${theme.background}`}
            >
              <p
                className="whitespace-pre-wrap
                  break-words text-sm leading-7
                  text-slate-700"
              >
                {assessment.instructions || "No extra instructions from your teacher."}
              </p>
            </div>
          </section>

          {/* SIMPLE ASSESSMENT SECURITY */}

          {settings.antiCheating && !isPhoto && (
            <section
              className="rounded-2xl border
                border-amber-200 bg-amber-50 p-5"
            >
              <div className="flex items-start gap-3">
                <ShieldCheck size={27} className="shrink-0 text-amber-700" />

                <div>
                  <h2 className="font-bold text-amber-900">Important Rules</h2>

                  <p className="mt-2 text-sm leading-6 text-amber-800">
                    Stay on the assessment page while answering questions.
                  </p>

                  <p className="mt-2 text-sm leading-6 text-amber-800">
                    Changing tabs may show a warning.
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN */}

        <aside className="min-w-0 space-y-4">
          {/* SCHEDULE */}

          <section
            className="rounded-2xl border
              border-slate-200 bg-white p-5"
          >
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <CalendarDays size={22} className={theme.text} />
              Important Dates
            </h2>

            <div className="mt-4 space-y-3">
              <div className="rounded-xl bg-blue-50 p-4">
                <p className="text-xs font-semibold text-blue-700">Opens on</p>

                <p className="mt-2 text-sm font-bold text-blue-900">
                  {formatAssessmentDate(assessment.startAt)}
                </p>
              </div>

              <div className="rounded-xl bg-orange-50 p-4">
                <p className="text-xs font-semibold text-orange-700">Finish by</p>

                <p className="mt-2 text-sm font-bold text-orange-900">
                  {formatAssessmentDate(assessment.endAt)}
                </p>
              </div>
            </div>
          </section>

          {/* ATTEMPT INFORMATION */}

          <section
            className="rounded-2xl border
              border-purple-100 bg-purple-50 p-5"
          >
            <div className="flex items-center gap-4">
              <div
                className="flex size-12 shrink-0
                  items-center justify-center
                  rounded-xl bg-purple-100
                  text-purple-700"
              >
                <Repeat size={26} />
              </div>

              <div>
                <p className="text-2xl font-bold text-purple-800">{settings.maxAttempts ?? "—"}</p>

                <p className="text-sm font-medium text-purple-700">Allowed Attempts</p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-5 text-purple-700">
              Maximum number of times you can submit this task.
            </p>
          </section>

          {/* FEEDBACK INFORMATION */}

          {!isPhoto && (
            <section
              className={`rounded-2xl border p-5
                ${
                  settings.instantFeedback
                    ? "border-green-100 bg-green-50"
                    : "border-slate-200 bg-white"
                }`}
            >
              <div className="flex items-start gap-3">
                <MessageSquare
                  size={25}
                  className={
                    settings.instantFeedback ? "shrink-0 text-green-700" : "shrink-0 text-slate-500"
                  }
                />

                <div>
                  <h2 className="font-bold text-slate-800">Instant Feedback</h2>

                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {settings.instantFeedback
                      ? "Enabled for this task."
                      : "Not available for this task."}
                  </p>
                </div>
              </div>
            </section>
          )}
        </aside>
      </div>

      {/* START OR HOMEWORK SUBMISSION */}

      <section
        className="rounded-2xl border
          border-slate-200 bg-white p-5 sm:p-6"
      >
        {startError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-3
              rounded-xl bg-red-50 p-4
              text-sm text-red-700"
          >
            <AlertCircle size={21} className="shrink-0" />

            <p>{startError}</p>
          </div>
        )}

        {isPhoto ? (
          <HomeworkSubmission key={assessment.id} assessment={assessment} />
        ) : isAvailable ? (
          <>
            <div className="flex items-center gap-3">
              <div
                className={`flex size-12 shrink-0
                  items-center justify-center
                  rounded-xl ${theme.background}
                  ${theme.text}`}
              >
                <PlayCircle size={27} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">Ready to begin?</h2>

                <p className="mt-1 text-sm text-slate-500">
                  Read the instructions before starting.
                </p>
              </div>
            </div>

            <p
              className="mt-4 rounded-xl bg-slate-50
                p-4 text-sm leading-6 text-slate-600"
            >
              If you have an unfinished attempt that is still active, you can continue it.
            </p>

            <button
              type="button"
              disabled={starting}
              onClick={handleStartAttempt}
              className={`mt-5 flex min-h-14 w-full
                items-center justify-center gap-3
                rounded-xl px-5 py-4 font-bold
                text-white transition-colors
                disabled:cursor-not-allowed
                disabled:opacity-60 ${theme.button}`}
            >
              {starting ? (
                <>
                  <LoaderCircle size={22} className="animate-spin" />
                  Opening your task...
                </>
              ) : (
                <>
                  Start / Continue {label}
                  <ArrowRight size={22} />
                </>
              )}
            </button>
          </>
        ) : (
          <div
            className={`flex items-start gap-4
              rounded-xl p-5
              ${isUpcoming ? "bg-blue-50 text-blue-800" : "bg-slate-100 text-slate-600"}`}
          >
            {isUpcoming ? (
              <LockKeyhole size={28} className="shrink-0" />
            ) : (
              <Archive size={28} className="shrink-0" />
            )}

            <div>
              <h2 className="font-bold">{isUpcoming ? "Coming Soon" : "This task has ended"}</h2>

              <p className="mt-2 text-sm leading-6">
                {isUpcoming
                  ? "You can start this task when it opens."
                  : "You cannot start a new attempt."}
              </p>

              {isUpcoming && (
                <p className="mt-2 text-sm font-semibold">
                  Opens: {formatAssessmentDate(assessment.startAt)}
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
