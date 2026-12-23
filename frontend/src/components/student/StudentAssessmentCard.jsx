import { Link } from "react-router-dom";

import {
  Clock,
  CalendarDays,
  FileQuestion,
  ArrowRight,
  Trophy,
  Camera,
  LockKeyhole,
  PlayCircle,
  Archive,
  CheckCircle2,
  CircleAlert,
  RotateCcw,
  Send,
} from "lucide-react";

import { STUDENT_ASSESSMENT_TYPES, formatAssessmentDate } from "../../constants/studentAssessment";

import {
  getAssessmentStatus,
  getAssessmentAction,
  getResultStatusLabel,
} from "../../utils/studentAssessmentStatus";

const CARD_THEMES = {
  assignment: {
    header: "bg-indigo-50",
    icon: "bg-indigo-100 text-indigo-600",
    button: "bg-indigo-600 hover:bg-indigo-700",
    text: "text-indigo-700",
  },

  homework: {
    header: "bg-orange-50",
    icon: "bg-orange-100 text-orange-600",
    button: "bg-orange-600 hover:bg-orange-700",
    text: "text-orange-700",
  },

  test: {
    header: "bg-cyan-50",
    icon: "bg-cyan-100 text-cyan-700",
    button: "bg-cyan-700 hover:bg-cyan-800",
    text: "text-cyan-700",
  },

  exam: {
    header: "bg-purple-50",
    icon: "bg-purple-100 text-purple-600",
    button: "bg-purple-600 hover:bg-purple-700",
    text: "text-purple-700",
  },
};

const STATUS_CONFIG = {
  available: {
    label: "Pending",
    color: "bg-indigo-100 text-indigo-800",
    border: "border-indigo-200",
    icon: PlayCircle,
  },

  in_progress: {
    label: "In Progress",
    color: "bg-amber-100 text-amber-800",
    border: "border-amber-200",
    icon: Clock,
  },

  completed: {
    label: "Completed",
    color: "bg-green-100 text-green-800",
    border: "border-green-200",
    icon: CheckCircle2,
  },

  awaiting_submission: {
    label: "Awaiting Submission",
    color: "bg-amber-100 text-amber-800",
    border: "border-amber-200",
    icon: Send,
  },

  upcoming: {
    label: "Coming Soon",
    color: "bg-blue-100 text-blue-800",
    border: "border-slate-200",
    icon: LockKeyhole,
  },

  missed: {
    label: "Missed",
    color: "bg-red-100 text-red-700",
    border: "border-red-200",
    icon: CircleAlert,
  },

  expired: {
    label: "Time Over",
    color: "bg-slate-100 text-slate-600",
    border: "border-slate-200",
    icon: Clock,
  },

  closed: {
    label: "Closed",
    color: "bg-slate-100 text-slate-600",
    border: "border-slate-200",
    icon: Archive,
  },
};

const DEFAULT_DESCRIPTIONS = {
  assignment: "Practice your English.",
  homework: "Complete your homework.",
  test: "Check your learning.",
  exam: "Complete your exam.",
};

function InfoItem({ icon: Icon, iconColor, label, value }) {
  return (
    <div
      className="flex min-w-0 flex-col items-center
        rounded-xl bg-slate-50 px-2 py-3 text-center"
    >
      <Icon size={23} className={iconColor} strokeWidth={1.8} />

      <p className="mt-2 break-words text-base font-bold text-slate-900">{value}</p>

      <p className="mt-1 text-xs text-slate-500">{label}</p>
    </div>
  );
}

export default function StudentAssessmentCard({ assessment }) {
  const config = STUDENT_ASSESSMENT_TYPES[assessment.type] || STUDENT_ASSESSMENT_TYPES.assignment;

  const theme = CARD_THEMES[assessment.type] || CARD_THEMES.assignment;

  const currentStatus = getAssessmentStatus(assessment);

  const status = STATUS_CONFIG[currentStatus] || STATUS_CONFIG.closed;

  const Icon = config.icon;
  const StatusIcon = status.icon;

  const isCompleted = currentStatus === "completed";

  const isInProgress = currentStatus === "in_progress";

  const isUpcoming = currentStatus === "upcoming";

  const isPending = currentStatus === "available";

  const isAwaitingSubmission = currentStatus === "awaiting_submission";

  const isPhoto = assessment.submissionMode === "photo";

  const label = assessment.type === "exam" ? "Exam" : config.label;

  const duration = assessment.settings?.durationMinutes;

  const maxAttempts = assessment.settings?.maxAttempts ?? 1;

  const attemptsUsed = assessment.attemptsUsed ?? 0;

  const attemptsRemaining = assessment.attemptsRemaining ?? Math.max(0, maxAttempts - attemptsUsed);

  const canRetry =
    isCompleted &&
    assessment.canStart === true &&
    assessment.availability === "available" &&
    attemptsRemaining > 0;

  const canViewResult = isCompleted && assessment.canViewResult === true;

  const description =
    assessment.description?.trim() ||
    DEFAULT_DESCRIPTIONS[assessment.type] ||
    "Open this task to see the instructions.";

  const detailsPath = `/student/assessments/${assessment.id}`;

  const actionPath = canViewResult ? "/student/results" : detailsPath;

  const attemptProgress = Math.min(
    100,
    Math.max(0, (attemptsUsed / Math.max(1, maxAttempts)) * 100),
  );

  return (
    <article
      className={`flex min-w-0 flex-col overflow-hidden
        rounded-2xl border bg-white transition-all
        hover:shadow-md ${status.border}`}
    >
      {/* CARD HEADER */}

      <div
        className={`border-b border-black/5 p-4 sm:p-5
          ${isCompleted ? "bg-green-50" : theme.header}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div
            className={`flex size-12 shrink-0 items-center
              justify-center rounded-2xl
              ${isCompleted ? "bg-green-100 text-green-600" : theme.icon}`}
          >
            {isCompleted ? <CheckCircle2 size={28} /> : <Icon size={28} strokeWidth={1.8} />}
          </div>

          <span
            className={`inline-flex items-center gap-1.5
              rounded-lg px-2.5 py-1.5 text-xs
              font-semibold ${status.color}`}
          >
            <StatusIcon size={14} />
            {status.label}
          </span>
        </div>

        <p
          className={`mt-4 text-xs font-semibold
            ${isCompleted ? "text-green-700" : theme.text}`}
        >
          {label}
        </p>

        <h3 className="mt-1 break-words text-lg font-bold text-slate-900">{assessment.title}</h3>
      </div>

      {/* CARD BODY */}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="line-clamp-2 min-h-10 text-sm leading-5 text-slate-600">{description}</p>

        {/* ASSESSMENT INFORMATION */}

        <div className="mt-4 grid grid-cols-3 gap-2">
          <InfoItem
            icon={isPhoto ? Camera : FileQuestion}
            iconColor="text-indigo-600"
            label={isPhoto ? "Submit" : "Questions"}
            value={isPhoto ? "Photo" : (assessment.questionCount ?? "—")}
          />

          <InfoItem
            icon={Trophy}
            iconColor="text-amber-600"
            label="Marks"
            value={assessment.totalMarks ?? "—"}
          />

          <InfoItem
            icon={Clock}
            iconColor="text-cyan-700"
            label="Time"
            value={duration ? `${duration} min` : "No timer"}
          />
        </div>

        {/* ATTEMPT PROGRESS */}

        <div className="mt-4 rounded-xl border border-slate-100 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Attempts Used</p>

            <p className="text-sm font-bold text-slate-800">
              {attemptsUsed}/{maxAttempts}
            </p>
          </div>

          <div
            role="progressbar"
            aria-label="Attempts used"
            aria-valuenow={attemptProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className={`h-full rounded-full transition-all
                ${isCompleted ? "bg-green-500" : "bg-indigo-500"}`}
              style={{
                width: `${attemptProgress}%`,
              }}
            />
          </div>

          {canRetry && (
            <p className="mt-2 text-xs font-medium text-indigo-600">
              {attemptsRemaining} {attemptsRemaining === 1 ? "attempt" : "attempts"} remaining
            </p>
          )}
        </div>

        {/* COMPLETED STATUS */}

        {isCompleted ? (
          <div className="my-4 flex items-start gap-3 rounded-xl bg-green-50 p-3 text-green-800">
            <CheckCircle2 size={22} className="mt-0.5 shrink-0" />

            <div>
              <p className="text-sm font-bold">Task Submitted</p>

              <p className="mt-1 text-xs">{getResultStatusLabel(assessment)}</p>
            </div>
          </div>
        ) : isAwaitingSubmission ? (
          <div className="my-4 flex items-start gap-3 rounded-xl bg-amber-50 p-3 text-amber-800">
            <CircleAlert size={22} className="shrink-0" />

            <div>
              <p className="text-sm font-bold">Submission Pending</p>

              <p className="mt-1 text-xs">Check your submission status.</p>
            </div>
          </div>
        ) : (
          /* DATE INFORMATION */

          <div
            className={`my-4 flex items-start gap-3
              rounded-xl p-3
              ${
                isUpcoming
                  ? "bg-blue-50 text-blue-800"
                  : isPending || isInProgress
                    ? "bg-orange-50 text-orange-800"
                    : "bg-slate-50 text-slate-600"
              }`}
          >
            <CalendarDays size={20} className="mt-0.5 shrink-0" />

            <div className="min-w-0">
              <p className="text-xs font-medium">
                {isUpcoming
                  ? "Opens on"
                  : isPending || isInProgress
                    ? "Finish by"
                    : "Scheduled end"}
              </p>

              <p className="mt-1 break-words text-sm font-semibold">
                {formatAssessmentDate(isUpcoming ? assessment.startAt : assessment.endAt)}
              </p>
            </div>
          </div>
        )}

        {/* ACTION BUTTONS */}

        <div className="mt-auto space-y-2">
          <Link
            to={actionPath}
            className={`flex min-h-12 items-center
              justify-center gap-2 rounded-xl px-4
              py-3 text-sm font-semibold
              transition-colors
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-indigo-600
              ${
                isCompleted
                  ? "bg-green-50 text-green-700 hover:bg-green-100"
                  : isInProgress
                    ? "bg-amber-500 text-white hover:bg-amber-600"
                    : isPending
                      ? `text-white ${theme.button}`
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
          >
            {isCompleted
              ? canViewResult
                ? "View Results"
                : "View Status"
              : getAssessmentAction(assessment)}

            {isUpcoming ? <LockKeyhole size={17} /> : <ArrowRight size={18} />}
          </Link>

          {/* OPTIONAL RETRY */}

          {canRetry && (
            <Link
              to={detailsPath}
              className="flex min-h-11 items-center
                justify-center gap-2 rounded-xl
                border border-indigo-200 px-4 py-2.5
                text-sm font-semibold text-indigo-700
                hover:bg-indigo-50"
            >
              <RotateCcw size={17} />
              Try Again
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
