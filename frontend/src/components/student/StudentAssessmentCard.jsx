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
} from "lucide-react";

import { STUDENT_ASSESSMENT_TYPES, formatAssessmentDate } from "../../constants/studentAssessment";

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
    label: "Open Now",
    color: "bg-green-100 text-green-800",
    border: "border-green-200",
    icon: PlayCircle,
  },

  upcoming: {
    label: "Coming Soon",
    color: "bg-blue-100 text-blue-800",
    border: "border-slate-200",
    icon: LockKeyhole,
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

  const status = STATUS_CONFIG[assessment.availability] || STATUS_CONFIG.closed;

  const Icon = config.icon;
  const StatusIcon = status.icon;

  const isAvailable = assessment.availability === "available";

  const isUpcoming = assessment.availability === "upcoming";

  const isPhoto = assessment.submissionMode === "photo";

  const label = assessment.type === "exam" ? "Exam" : config.label;

  const duration = assessment.settings?.durationMinutes;

  const description =
    assessment.description?.trim() ||
    DEFAULT_DESCRIPTIONS[assessment.type] ||
    "Open this task to see the instructions.";

  return (
    <article
      className={`flex min-w-0 flex-col overflow-hidden
        rounded-2xl border bg-white transition-shadow
        hover:shadow-md ${status.border}`}
    >
      {/* CARD HEADER */}

      <div
        className={`border-b border-black/5
          p-4 sm:p-5 ${theme.header}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div
            className={`flex size-12 shrink-0
              items-center justify-center rounded-2xl
              ${theme.icon}`}
          >
            <Icon size={28} strokeWidth={1.8} />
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
            ${theme.text}`}
        >
          {label}
        </p>

        <h3 className="mt-1 break-words text-lg font-bold text-slate-900">{assessment.title}</h3>
      </div>

      {/* CARD BODY */}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p
          className="line-clamp-2 min-h-10
            text-sm leading-5 text-slate-600"
        >
          {description}
        </p>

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

        {/* DATE INFORMATION */}

        <div
          className={`my-4 flex items-start gap-3
            rounded-xl p-3
            ${
              isUpcoming
                ? "bg-blue-50 text-blue-800"
                : isAvailable
                  ? "bg-orange-50 text-orange-800"
                  : "bg-slate-50 text-slate-600"
            }`}
        >
          <CalendarDays size={20} className="mt-0.5 shrink-0" />

          <div className="min-w-0">
            <p className="text-xs font-medium">
              {isUpcoming ? "Opens on" : isAvailable ? "Finish by" : "Ended on"}
            </p>

            <p className="mt-1 break-words text-sm font-semibold">
              {formatAssessmentDate(isUpcoming ? assessment.startAt : assessment.endAt)}
            </p>
          </div>
        </div>

        {/* ACTION BUTTON */}

        <Link
          to={`/student/assessments/${assessment.id}`}
          className={`mt-auto flex min-h-12
            items-center justify-center gap-2
            rounded-xl px-4 py-3 text-sm
            font-semibold transition-colors
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-indigo-600
            ${
              isAvailable
                ? `text-white ${theme.button}`
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
        >
          {isAvailable ? `Open ${label}` : "View Details"}

          {isUpcoming ? <LockKeyhole size={17} /> : <ArrowRight size={18} />}
        </Link>
      </div>
    </article>
  );
}
