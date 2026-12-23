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

export default function SubmissionCard({ submission, onView, onGrade, onPublish, processing }) {
  const status = GRADING_STATUS[submission.gradingStatus];

  const pending = submission.gradingStatus === "pending";
  const manualReview = submission.gradingStatus === "manual_review";
  const graded = submission.gradingStatus === "graded";
  const published = submission.resultStatus === "published";
  const photo = submission.submissionMode === "photo";

  return (
    <article className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          {SUBMISSION_TYPES[submission.assessmentType] || "Assessment"}
        </span>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            status?.color || "bg-slate-100 text-slate-600"
          }`}
        >
          {status?.label || submission.gradingStatus}
        </span>
      </div>

      {/* STUDENT INFORMATION */}

      <div>
        <h3 className="font-bold text-slate-900">{submission.assessmentTitle}</h3>

        <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
          <UserRound size={16} />
          {submission.studentName}
        </p>
      </div>

      {/* MARKS AND SUBMISSION SUMMARY */}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Obtained Marks</p>

          <p className="mt-1 text-xl font-bold text-slate-900">
            {submission.obtainedMarks ?? "—"}

            <span className="text-sm font-medium text-slate-500">/{submission.totalMarks}</span>
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3">
          <p className="flex items-center gap-1 text-xs text-slate-500">
            {photo ? <Images size={14} /> : <FileText size={14} />}

            {photo ? "Photos" : "Answered"}
          </p>

          <p className="mt-1 text-xl font-bold text-slate-900">
            {photo
              ? submission.photoCount
              : `${submission.answeredCount}/${submission.questionCount}`}
          </p>
        </div>
      </div>

      {/* SUBMISSION DATE */}

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <CalendarDays size={16} />

        {formatSubmissionDate(submission.submittedAt)}

        <span className="ml-auto">Attempt {submission.attemptNumber}</span>
      </div>

      {/* PUBLISHED RESULT STATUS */}

      {published && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-green-100 bg-green-50 p-3 text-sm font-semibold text-green-700">
          <CheckCircle2 size={17} />
          Result Published
        </div>
      )}

      {/* ACTION BUTTONS */}

      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        {/* VIEW SUBMISSION */}

        <button
          type="button"
          disabled={processing}
          onClick={() => onView(submission)}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {manualReview ? <ClipboardPen size={17} /> : <Eye size={17} />}

          {manualReview ? "Review Submission" : "View Submission"}
        </button>

        {/* AUTOMATIC GRADING */}

        {pending && !published && (
          <button
            type="button"
            disabled={processing}
            onClick={() => onGrade(submission)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {processing ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Calculator size={17} />
            )}

            {processing ? "Processing..." : photo ? "Prepare Review" : "Auto Grade"}
          </button>
        )}

        {/* PUBLISH RESULT */}

        {graded && !published && (
          <button
            type="button"
            disabled={processing}
            onClick={() => onPublish(submission)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Send size={17} />
            Publish Result
          </button>
        )}
      </div>
    </article>
  );
}
