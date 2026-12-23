import {
  CheckCircle2,
  Images,
  CalendarDays,
  Clock,
  ArrowLeft,
  Plus,
  Layers,
  House,
  Award,
  Sparkles,
} from "lucide-react";

import { Link } from "react-router-dom";

import HomeworkPhotoGallery from "../assessment/HomeworkPhotoGallery";

export default function HomeworkSuccess({ submission, canSubmitAgain = false, onSubmitAgain }) {
  const submittedDate = new Date(submission.submittedAt);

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
    <section className="mx-auto max-w-xl space-y-5">
      {/* SUCCESS CARD */}

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {/* SUCCESS HEADER */}

        <div className="relative overflow-hidden bg-linear-to-b from-emerald-100 to-emerald-50 px-5 py-8 text-center sm:py-10">
          {/* DECORATIONS */}

          <Sparkles
            size={30}
            aria-hidden="true"
            className="absolute top-8 left-[15%] rotate-12 text-orange-400"
          />

          <Sparkles
            size={25}
            aria-hidden="true"
            className="absolute top-12 right-[15%] -rotate-12 text-violet-400"
          />

          <div
            aria-hidden="true"
            className="absolute top-24 left-[9%] size-3 rotate-45 rounded-sm bg-amber-300"
          />

          <div
            aria-hidden="true"
            className="absolute top-28 right-[10%] size-3 rounded-full bg-emerald-300"
          />

          {/* SUCCESS ICON */}

          <div className="relative mx-auto flex size-28 items-center justify-center rounded-full bg-emerald-200/60 sm:size-32">
            <div className="flex size-22 items-center justify-center rounded-full bg-emerald-200 sm:size-26">
              <div className="flex size-17 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 sm:size-20">
                <CheckCircle2 size={45} strokeWidth={2} />
              </div>
            </div>
          </div>

          <h2 className="mt-5 text-2xl font-extrabold text-emerald-900 sm:text-3xl">
            Homework Submitted!
          </h2>

          <p className="mt-2 font-semibold text-emerald-700">Great work!</p>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
            Your notebook photos have been sent to your teacher.
          </p>
        </div>

        {/* SUBMISSION SUMMARY */}

        <div className="space-y-5 p-5 sm:p-7">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Submission Summary</h3>

            <p className="mt-1 text-sm text-slate-500">Here are your homework details.</p>
          </div>

          {/* STATISTICS */}

          <div className="grid grid-cols-2 gap-3">
            {/* PHOTOS */}

            <div className="rounded-2xl border border-orange-100 bg-orange-50 p-4 text-center sm:p-5">
              <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                <Images size={25} />
              </div>

              <p className="mt-3 text-3xl font-extrabold text-orange-700">{photoCount}</p>

              <p className="mt-1 text-xs font-medium text-orange-700 sm:text-sm">
                Photos Submitted
              </p>
            </div>

            {/* ATTEMPT NUMBER */}

            <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-center sm:p-5">
              <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                <Layers size={25} />
              </div>

              <p className="mt-3 text-3xl font-extrabold text-indigo-700">
                {submission.attemptNumber == null
                  ? "—"
                  : String(submission.attemptNumber).padStart(2, "0")}
              </p>

              <p className="mt-1 text-xs font-medium text-indigo-700 sm:text-sm">Attempt Number</p>
            </div>
          </div>

          {/* SUBMISSION DATE */}

          <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <CalendarDays size={23} />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">Submitted on</p>

              <p className="mt-1 break-words text-sm font-bold text-slate-800">{formattedDate}</p>
            </div>
          </div>

          {/* GRADING STATUS */}

          <div
            className={`flex items-start gap-3 rounded-2xl border p-4 ${
              graded ? "border-emerald-100 bg-emerald-50" : "border-amber-100 bg-amber-50"
            }`}
          >
            <div
              className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                graded ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"
              }`}
            >
              {graded ? <CheckCircle2 size={24} /> : <Clock size={24} />}
            </div>

            <div>
              <h3 className={`font-bold ${graded ? "text-emerald-800" : "text-amber-800"}`}>
                {graded ? "Homework Graded" : "Waiting for Teacher Review"}
              </h3>

              <p
                className={`mt-1 text-sm leading-relaxed ${
                  graded ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                {graded
                  ? "Check My Results to see if your result has been published."
                  : "Your teacher will check your homework and give marks."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* SUBMITTED PHOTO GALLERY */}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 px-1">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Submitted Photos</h3>

            <p className="mt-1 text-xs text-slate-500">View your uploaded notebook pages.</p>
          </div>

          <span className="shrink-0 rounded-lg bg-orange-100 px-3 py-1.5 text-xs font-bold text-orange-700">
            {photoCount} {photoCount === 1 ? "photo" : "photos"}
          </span>
        </div>

        <HomeworkPhotoGallery
          key={submission.id}
          submissionId={submission.id}
          photoCount={photoCount}
        />
      </div>

      {/* NAVIGATION AND ACTIONS */}

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        {/* ANOTHER ATTEMPT */}

        {canSubmitAgain && typeof onSubmitAgain === "function" && (
          <div className="space-y-3 rounded-2xl border border-orange-100 bg-orange-50 p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                <Plus size={23} />
              </div>

              <div>
                <h4 className="text-sm font-bold text-orange-900">Another Attempt Available</h4>

                <p className="mt-1 text-xs leading-relaxed text-orange-700">
                  You can submit another version of your homework.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSubmitAgain}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm font-bold text-orange-700 hover:bg-orange-100"
            >
              <Plus size={19} />
              Submit Another Attempt
            </button>
          </div>
        )}

        {/* PRIMARY ACTION */}

        <Link
          to="/student/homework"
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-4 font-bold text-white transition-colors hover:bg-orange-700"
        >
          <ArrowLeft size={21} />
          Back to Homework
        </Link>

        {/* SECONDARY ACTIONS */}

        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/student/dashboard"
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <House size={19} className="shrink-0 text-indigo-600" />
            Home
          </Link>

          <Link
            to="/student/results"
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Award size={19} className="shrink-0 text-amber-600" />
            My Results
          </Link>
        </div>
      </div>

      <p className="pb-2 text-center text-xs text-slate-400">Keep learning. Keep improving.</p>
    </section>
  );
}
