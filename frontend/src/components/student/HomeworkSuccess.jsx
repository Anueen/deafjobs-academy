import {
  CheckCircle2,
  Images,
  CalendarDays,
  Clock,
  ArrowLeft,
  Plus,
  Layers,
  Award,
} from "lucide-react";

import { Link } from "react-router-dom";

import HomeworkPhotoGallery from "../assessment/HomeworkPhotoGallery";

export default function HomeworkSuccess({ submission, canSubmitAgain = false, onSubmitAgain }) {
  const submittedDate = new Date(submission.submittedAt ?? "");

  const formattedDate = Number.isNaN(submittedDate.getTime())
    ? "Not available"
    : submittedDate.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

  const graded = submission.gradingStatus === "graded";

  const photoCount = submission.photoCount ?? 0;

  return (
    <section className="min-w-0 space-y-4">
      {/* COMPACT SUCCESS HEADER */}

      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 size={27} />
        </div>

        <div className="min-w-0">
          <h2 className="font-bold text-emerald-900">Homework Submitted!</h2>

          <p className="mt-1 text-xs leading-5 text-emerald-700">
            Your notebook photos have been sent to your teacher.
          </p>
        </div>
      </div>

      {/* COMPACT STATISTICS */}

      <div className="grid grid-cols-2 gap-2">
        {/* PHOTO COUNT */}

        <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-orange-100 bg-orange-50 p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
            <Images size={19} />
          </div>

          <div className="min-w-0">
            <p className="text-base font-bold text-orange-800">{photoCount}</p>

            <p className="text-[11px] text-orange-700">Photos Submitted</p>
          </div>
        </div>

        {/* ATTEMPT NUMBER */}

        <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50 p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
            <Layers size={19} />
          </div>

          <div className="min-w-0">
            <p className="text-base font-bold text-indigo-800">{submission.attemptNumber ?? "—"}</p>

            <p className="text-[11px] text-indigo-700">Attempt Number</p>
          </div>
        </div>
      </div>

      {/* SUBMISSION DATE */}

      <div className="flex items-center gap-2 text-xs text-slate-500">
        <CalendarDays size={16} className="shrink-0 text-orange-600" />

        <p className="leading-5">
          <span className="font-semibold">Submitted:</span> {formattedDate}
        </p>
      </div>

      {/* GRADING STATUS */}

      <div
        className={`flex items-start gap-2.5 rounded-xl p-3 ${
          graded ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
        }`}
      >
        {graded ? (
          <CheckCircle2 size={20} className="shrink-0" />
        ) : (
          <Clock size={20} className="shrink-0" />
        )}

        <div className="min-w-0">
          <h3 className="text-sm font-semibold">
            {graded ? "Homework Graded" : "Waiting for Teacher Review"}
          </h3>

          <p className="mt-1 text-xs leading-5">
            {graded
              ? "Check My Results for your published result."
              : "Your teacher will check your homework and give marks."}
          </p>
        </div>
      </div>

      {/* SUBMITTED PHOTOS */}

      {photoCount > 0 && (
        <div className="min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Submitted Photos</h3>

            <span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700">
              {photoCount} {photoCount === 1 ? "photo" : "photos"}
            </span>
          </div>

          <HomeworkPhotoGallery
            key={submission.id}
            submissionId={submission.id}
            photoCount={photoCount}
            showHeader={false}
          />
        </div>
      )}

      {/* ANOTHER ATTEMPT */}

      {canSubmitAgain && typeof onSubmitAgain === "function" && (
        <button
          type="button"
          onClick={onSubmitAgain}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2.5 text-sm font-semibold text-orange-700 transition-colors hover:bg-orange-100"
        >
          <Plus size={18} />
          Submit Another Attempt
        </button>
      )}

      {/* NAVIGATION */}

      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
        <Link
          to="/student/homework"
          className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
        >
          <ArrowLeft size={17} className="shrink-0" />
          Homework
        </Link>

        <Link
          to="/student/results"
          className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-orange-600 px-2 py-2.5 text-xs font-semibold text-white hover:bg-orange-700 sm:text-sm"
        >
          <Award size={17} className="shrink-0" />
          My Results
        </Link>
      </div>
    </section>
  );
}
