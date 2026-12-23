import {
  Award,
  CalendarDays,
  MessageSquare,
} from "lucide-react";

import {
  SUBMISSION_TYPES,
  formatSubmissionDate,
} from "../../constants/grading";

export default function ResultCard({
  result,
}) {
  const passed = result.outcome === "pass";

  const percentage = Math.min(
    100,
    Math.max(
      0,
      Number(result.percentage) || 0
    )
  );

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

      <div className="space-y-3 p-5">

        <div className="flex items-center justify-between gap-3">

          <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {SUBMISSION_TYPES[
              result.assessmentType
            ]}
          </span>

          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              passed
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {passed ? "PASS" : "FAIL"}
          </span>
        </div>

        <h3 className="font-bold text-slate-900">
          {result.assessmentTitle}
        </h3>

        {result.studentName && (
          <p className="text-sm text-slate-500">
            {result.studentName}
          </p>
        )}

        <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-4">

          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
            <Award size={26} />
          </div>

          <div className="flex-1">
            <p className="text-xs text-slate-500">
              Obtained Marks
            </p>

            <p className="text-2xl font-bold text-slate-900">
              {result.obtainedMarks}

              <span className="text-sm font-medium text-slate-500">
                /{result.totalMarks}
              </span>
            </p>
          </div>

          <p className="text-xl font-bold text-indigo-600">
            {percentage.toFixed(2)}%
          </p>
        </div>

        <div
          role="progressbar"
          aria-label="Assessment score"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percentage}
          className="h-2 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            className={`h-full rounded-full ${
              passed
                ? "bg-green-500"
                : "bg-red-500"
            }`}
            style={{
              width: `${percentage}%`,
            }}
          />
        </div>

        <div className="flex justify-between text-xs text-slate-500">
          <span>
            Passing marks: {result.passingMarks}
          </span>

          <span>
            Attempt {result.attemptNumber}
          </span>
        </div>

        {result.remarks && (
          <div className="rounded-xl bg-indigo-50 p-4">

            <h4 className="flex items-center gap-2 text-sm font-bold text-indigo-800">
              <MessageSquare size={17} />
              Teacher Feedback
            </h4>

            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-indigo-700">
              {result.remarks}
            </p>
          </div>
        )}

        <div className="flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <CalendarDays size={16} />

          Published:{" "}
          {formatSubmissionDate(
            result.publishedAt
          )}
        </div>
      </div>
    </article>
  );
}
