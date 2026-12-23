import {
  UserRound,
  CalendarDays,
  Eye,
  Calculator,
  Images,
  FileText,
  LoaderCircle,
  CheckCircle2,
  Send,
  ClipboardPen,
} from "lucide-react";

import { GRADING_STATUS, SUBMISSION_TYPES, formatSubmissionDate } from "../../constants/grading";

const TYPE_COLORS = {
  assignment: "bg-indigo-50 text-indigo-700",
  homework: "bg-orange-50 text-orange-700",
  test: "bg-cyan-50 text-cyan-700",
  exam: "bg-purple-50 text-purple-700",
};

function TypeBadge({ type }) {
  return (
    <span
      className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${
        TYPE_COLORS[type] || "bg-slate-100 text-slate-600"
      }`}
    >
      {SUBMISSION_TYPES[type] || "Assessment"}
    </span>
  );
}

function StatusBadge({ submission }) {
  const published = submission.resultStatus === "published";

  const status = GRADING_STATUS[submission.gradingStatus];

  if (published) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
        <CheckCircle2 size={13} />
        Published
      </span>
    );
  }

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        status?.color || "bg-slate-100 text-slate-600"
      }`}
    >
      {submission.gradingStatus === "graded"
        ? "Ready to Publish"
        : status?.label || submission.gradingStatus}
    </span>
  );
}

function Marks({ submission }) {
  return (
    <span className="whitespace-nowrap font-bold tabular-nums text-slate-900">
      {submission.obtainedMarks ?? "—"}
      <span className="text-xs font-medium text-slate-400">/{submission.totalMarks}</span>
    </span>
  );
}

function AnswerSummary({ submission }) {
  const photo = submission.submissionMode === "photo";

  const total = submission.questionCount || 0;
  const answered = submission.answeredCount || 0;

  const percentage = total ? Math.min(100, (answered / total) * 100) : 0;

  if (photo) {
    return (
      <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
        <Images size={16} className="text-orange-500" />
        {submission.photoCount || 0} photos
      </span>
    );
  }

  return (
    <div className="min-w-16 max-w-24 space-y-1.5">
      <p className="text-sm font-semibold tabular-nums text-slate-700">
        {answered}/{total}
      </p>

      <div
        role="progressbar"
        aria-label="Questions answered"
        aria-valuemin={0}
        aria-valuemax={total || 1}
        aria-valuenow={Math.min(answered, total)}
        className="h-1.5 overflow-hidden rounded-full bg-slate-100"
      >
        <div className="h-full rounded-full bg-indigo-500" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}

function SubmissionActions({
  submission,
  onView,
  onGrade,
  onPublish,
  processing,
  busy = false,
  compact = false,
}) {
  const pending = submission.gradingStatus === "pending";
  const manualReview = submission.gradingStatus === "manual_review";
  const graded = submission.gradingStatus === "graded";
  const published = submission.resultStatus === "published";
  const photo = submission.submissionMode === "photo";

  const disabled = busy || processing;

  const secondaryClass = `
    inline-flex min-h-9 items-center justify-center gap-1.5
    rounded-lg border border-slate-200 bg-white px-3 py-2
    text-xs font-semibold text-slate-700 transition
    hover:border-indigo-200 hover:bg-indigo-50
    hover:text-indigo-700 disabled:cursor-not-allowed
    disabled:opacity-50
    ${compact ? "" : "flex-1"}
  `;

  const primaryClass = `
    inline-flex min-h-9 items-center justify-center gap-1.5
    rounded-lg bg-indigo-600 px-3 py-2
    text-xs font-semibold text-white transition
    hover:bg-indigo-700 disabled:cursor-not-allowed
    disabled:opacity-50
    ${compact ? "" : "flex-1"}
  `;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onView(submission)}
        className={manualReview && !published ? primaryClass : secondaryClass}
        title={manualReview ? "Review submission" : "View submission"}
      >
        {manualReview ? <ClipboardPen size={15} /> : <Eye size={15} />}

        {manualReview ? "Review" : compact ? "View" : "View Submission"}
      </button>

      {pending && !published && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onGrade(submission)}
          className={primaryClass}
        >
          {processing ? (
            <LoaderCircle size={15} className="animate-spin" />
          ) : (
            <Calculator size={15} />
          )}

          {processing ? "Processing..." : photo ? "Prepare Review" : "Auto Grade"}
        </button>
      )}

      {graded && !published && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPublish(submission)}
          className={primaryClass}
        >
          <Send size={14} />

          {compact ? "Publish" : "Publish Result"}
        </button>
      )}
    </div>
  );
}

/* DESKTOP TABLE ROW */

export function SubmissionRow(props) {
  const { submission } = props;

  return (
    <tr className="border-b border-slate-100 transition last:border-0 hover:bg-slate-50/70">
      {/* STUDENT */}

      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <UserRound size={18} />
          </div>

          <div className="min-w-0">
            <p className="font-semibold text-slate-900">
              {submission.studentName || "Unknown student"}
            </p>

            <p className="mt-0.5 text-xs text-slate-400">Attempt {submission.attemptNumber}</p>
          </div>
        </div>
      </td>

      {/* ASSESSMENT */}

      <td className="px-4 py-4">
        <p className="max-w-64 font-semibold text-slate-800">
          {submission.assessmentTitle || "Assessment"}
        </p>

        <div className="mt-1.5">
          <TypeBadge type={submission.assessmentType} />
        </div>
      </td>

      {/* MARKS */}

      <td className="px-4 py-4">
        <Marks submission={submission} />
      </td>

      {/* ANSWERED */}

      <td className="px-4 py-4">
        <AnswerSummary submission={submission} />
      </td>

      {/* DATE */}

      <td className="px-4 py-4">
        <div className="flex items-start gap-2 text-xs text-slate-500">
          <CalendarDays size={15} className="mt-0.5 shrink-0 text-slate-400" />

          <span>{formatSubmissionDate(submission.submittedAt)}</span>
        </div>
      </td>

      {/* STATUS */}

      <td className="px-4 py-4">
        <StatusBadge submission={submission} />
      </td>

      {/* ACTIONS */}

      <td className="px-4 py-4">
        <SubmissionActions {...props} compact />
      </td>
    </tr>
  );
}

/* MOBILE AND TABLET CARD */

export default function SubmissionCard(props) {
  const { submission } = props;

  const photo = submission.submissionMode === "photo";

  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="space-y-4 p-4">
        {/* TYPE AND STATUS */}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <TypeBadge type={submission.assessmentType} />

          <StatusBadge submission={submission} />
        </div>

        {/* ASSESSMENT */}

        <div>
          <h3 className="font-bold text-slate-900">{submission.assessmentTitle}</h3>

          <p className="mt-1.5 flex items-center gap-2 text-sm text-slate-500">
            <UserRound size={15} />
            {submission.studentName || "Unknown student"}
          </p>
        </div>

        {/* MARKS AND ANSWERS */}

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="mb-1 text-xs text-slate-500">Obtained Marks</p>

            <div className="text-xl">
              <Marks submission={submission} />
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 p-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs text-slate-500">
              {photo ? <Images size={13} /> : <FileText size={13} />}

              {photo ? "Photos" : "Answered"}
            </p>

            <AnswerSummary submission={submission} />
          </div>
        </div>

        {/* DATE AND ATTEMPT */}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <CalendarDays size={14} />
            {formatSubmissionDate(submission.submittedAt)}
          </span>

          <span>Attempt {submission.attemptNumber}</span>
        </div>
      </div>

      {/* ACTIONS */}

      <div className="border-t border-slate-100 bg-slate-50/50 p-3">
        <SubmissionActions {...props} />
      </div>
    </article>
  );
}
