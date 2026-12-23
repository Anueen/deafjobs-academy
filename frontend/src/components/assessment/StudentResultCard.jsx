import {
  Award,
  CalendarDays,
  MessageSquare,
  ClipboardList,
  BookOpen,
  FileText,
  GraduationCap,
  CheckCircle2,
  CircleAlert,
  Layers,
  Target,
} from "lucide-react";

import { SUBMISSION_TYPES, formatSubmissionDate } from "../../constants/grading";

const THEMES = {
  assignment: {
    icon: ClipboardList,
    background: "bg-indigo-50",
    text: "text-indigo-700",
    progress: "bg-indigo-500",
  },

  homework: {
    icon: BookOpen,
    background: "bg-orange-50",
    text: "text-orange-700",
    progress: "bg-orange-500",
  },

  test: {
    icon: FileText,
    background: "bg-cyan-50",
    text: "text-cyan-700",
    progress: "bg-cyan-500",
  },

  exam: {
    icon: GraduationCap,
    background: "bg-purple-50",
    text: "text-purple-700",
    progress: "bg-purple-500",
  },
};

const DEFAULT_THEME = {
  icon: Award,
  background: "bg-slate-100",
  text: "text-slate-700",
  progress: "bg-slate-500",
};

export default function StudentResultCard({ result }) {
  const theme = THEMES[result.assessmentType] || DEFAULT_THEME;

  const Icon = theme.icon;

  const passed = result.outcome === "pass";
  const failed = result.outcome === "fail";

  const rawPercentage = Number(result.percentage);

  const percentage =
    result.percentage != null && Number.isFinite(rawPercentage)
      ? Math.min(100, Math.max(0, rawPercentage))
      : null;

  const percentageLabel = percentage === null ? "—" : `${Number(percentage.toFixed(2))}%`;

  const typeLabel = SUBMISSION_TYPES[result.assessmentType] || "Assessment";

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* CARD HEADER */}

      <div className={`p-4 sm:p-5 ${theme.background}`}>
        <div className="flex items-start gap-3">
          <div
            className={`flex size-12 shrink-0 items-center justify-center rounded-xl bg-white ${theme.text}`}
          >
            <Icon size={25} />
          </div>

          <div className="min-w-0 flex-1">
            <p className={`text-xs font-semibold ${theme.text}`}>{typeLabel}</p>

            <h3 className="mt-1 break-words font-bold leading-snug text-slate-900">
              {result.assessmentTitle}
            </h3>
          </div>

          {/* RESULT STATUS */}

          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold ${
              passed
                ? "bg-emerald-100 text-emerald-700"
                : failed
                  ? "bg-orange-100 text-orange-700"
                  : "bg-slate-100 text-slate-600"
            }`}
          >
            {passed ? <CheckCircle2 size={14} /> : <CircleAlert size={14} />}

            {passed ? "Passed" : failed ? "Not Passed" : "Unknown"}
          </span>
        </div>
      </div>

      {/* MAIN CONTENT */}

      <div className="space-y-4 p-4 sm:p-5">
        {/* MARKS AND PERCENTAGE */}

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">Your Marks</p>

            <p className="mt-1 text-3xl font-extrabold tabular-nums text-slate-900">
              {result.obtainedMarks ?? "—"}

              <span className="text-lg font-semibold text-slate-400">
                /{result.totalMarks ?? "—"}
              </span>
            </p>
          </div>

          <div className={`rounded-xl px-3 py-3 text-center ${theme.background} ${theme.text}`}>
            <p className="text-xl font-extrabold tabular-nums">{percentageLabel}</p>

            <p className="mt-1 text-xs font-medium">Score</p>
          </div>
        </div>

        {/* SCORE PROGRESS */}

        {percentage !== null && (
          <div
            role="progressbar"
            aria-label="Assessment score"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentage}
            className="h-2.5 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className={`h-full rounded-full ${theme.progress}`}
              style={{
                width: `${percentage}%`,
              }}
            />
          </div>
        )}

        {/* PASSING MARKS AND ATTEMPT */}

        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3">
            <Target size={20} className="shrink-0 text-slate-500" />

            <div>
              <p className="text-xs text-slate-500">Pass Marks</p>

              <p className="mt-1 text-sm font-bold text-slate-800">{result.passingMarks ?? "—"}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3">
            <Layers size={20} className="shrink-0 text-slate-500" />

            <div>
              <p className="text-xs text-slate-500">Attempt</p>

              <p className="mt-1 text-sm font-bold text-slate-800">{result.attemptNumber ?? "—"}</p>
            </div>
          </div>
        </div>

        {/* LEARNING MESSAGE */}

        {passed && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
            <CheckCircle2 size={20} className="shrink-0" />
            Well done! Keep learning.
          </div>
        )}

        {failed && (
          <div className="flex items-center gap-2 rounded-xl bg-orange-50 p-3 text-sm font-medium text-orange-700">
            <BookOpen size={20} className="shrink-0" />
            Keep practising. You can improve.
          </div>
        )}

        {/* TEACHER FEEDBACK */}

        {result.remarks && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
            <h4 className="flex items-center gap-2 text-sm font-bold text-indigo-800">
              <MessageSquare size={18} />
              Teacher Feedback
            </h4>

            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-indigo-700">
              {result.remarks}
            </p>
          </div>
        )}

        {/* PUBLISHED DATE */}

        <div className="flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <CalendarDays size={16} className="shrink-0" />

          <span>
            Published:{" "}
            {result.publishedAt ? formatSubmissionDate(result.publishedAt) : "Not available"}
          </span>
        </div>
      </div>
    </article>
  );
}
