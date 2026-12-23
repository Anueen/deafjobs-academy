import { Link } from "react-router-dom";

import {
  CheckCircle2,
  House,
  ArrowLeft,
  Clock,
  ClipboardCheck,
  Layers,
  Award,
  Sparkles,
  Info,
} from "lucide-react";

export default function AttemptSuccess({ attempt }) {
  const automatic = attempt.status === "auto_submitted";

  const graded = attempt.status === "graded";

  const answeredCount = attempt.answeredCount ?? 0;

  const questionCount = attempt.questionCount ?? 0;

  const unansweredCount = Math.max(0, questionCount - answeredCount);

  const progress = questionCount
    ? Math.min(100, Math.round((answeredCount / questionCount) * 100))
    : 0;

  return (
    <div className="mx-auto max-w-xl py-3 sm:py-6">
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {/* SUCCESS HEADER */}

        <div className="relative overflow-hidden bg-linear-to-b from-emerald-100 to-emerald-50 px-5 py-8 text-center sm:py-10">
          {/* DECORATIONS */}

          <Sparkles
            size={30}
            aria-hidden="true"
            className="absolute top-8 left-[15%] rotate-12 text-amber-400"
          />

          <Sparkles
            size={24}
            aria-hidden="true"
            className="absolute top-12 right-[15%] -rotate-12 text-violet-400"
          />

          <div
            aria-hidden="true"
            className="absolute top-24 left-[9%] size-3 rotate-45 rounded-sm bg-indigo-300"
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

          <h1 className="mt-5 text-3xl font-extrabold text-emerald-900 sm:text-4xl">
            {automatic ? "Assessment Submitted" : "Great Work!"}
          </h1>

          <p className="mt-2 font-semibold text-emerald-700">Successfully submitted</p>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
            {automatic
              ? "Your assessment ended. Your saved answers were submitted automatically."
              : "Your answers have been submitted to your teacher."}
          </p>
        </div>

        {/* MAIN CONTENT */}

        <div className="space-y-6 p-5 sm:p-7">
          {/* SUBMISSION SUMMARY */}

          <div>
            <h2 className="text-lg font-bold text-slate-900">Submission Summary</h2>

            <p className="mt-1 text-sm text-slate-500">Here is your assessment activity.</p>
          </div>

          {/* STATISTICS */}

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-center sm:p-5">
              <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                <ClipboardCheck size={24} />
              </div>

              <p className="mt-3 text-3xl font-extrabold text-indigo-700">
                {answeredCount}
                <span className="text-lg font-semibold text-indigo-400">/{questionCount}</span>
              </p>

              <p className="mt-1 text-xs font-medium text-indigo-700 sm:text-sm">
                Questions Answered
              </p>
            </div>

            <div className="rounded-2xl border border-purple-100 bg-purple-50 p-4 text-center sm:p-5">
              <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
                <Layers size={24} />
              </div>

              <p className="mt-3 text-3xl font-extrabold text-purple-700">
                {String(attempt.attemptNumber ?? 1).padStart(2, "0")}
              </p>

              <p className="mt-1 text-xs font-medium text-purple-700 sm:text-sm">Attempt Number</p>
            </div>
          </div>

          {/* ANSWER COMPLETION */}

          <div className="rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-700">Answer completion</p>

              <span className="text-sm font-bold text-indigo-600">{progress}%</span>
            </div>

            <div
              role="progressbar"
              aria-label="Answer completion"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="mt-3 h-2.5 overflow-hidden rounded-full bg-indigo-100"
            >
              <div
                className="h-full rounded-full bg-indigo-600 transition-all motion-reduce:transition-none"
                style={{
                  width: `${progress}%`,
                }}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-indigo-700">{answeredCount} answered</span>

              <span className="text-slate-500">{unansweredCount} unanswered</span>
            </div>
          </div>

          {/* AUTOMATIC SUBMISSION NOTICE */}

          {automatic && (
            <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">
              <Info size={22} className="shrink-0 text-blue-600" />

              <div>
                <p className="text-sm font-bold text-blue-800">Automatically Submitted</p>

                <p className="mt-1 text-sm leading-relaxed text-blue-700">
                  Your saved answers have been submitted. No further action is required for this
                  attempt.
                </p>
              </div>
            </div>
          )}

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
                {graded ? "Grading Completed" : "Waiting for Grading"}
              </h3>

              <p
                className={`mt-1 text-sm leading-relaxed ${
                  graded ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                {graded
                  ? "Check My Results to see if your result has been published."
                  : "Your result will appear after your teacher publishes it."}
              </p>
            </div>
          </div>

          {/* NAVIGATION */}

          <div className="space-y-3">
            <Link
              to="/student/dashboard"
              className="flex min-h-13 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3.5 font-bold text-white transition-colors hover:bg-indigo-700"
            >
              <House size={21} />
              Back to Home
            </Link>

            <div className="grid grid-cols-2 gap-3">
              <Link
                to={`/student/assessments/${attempt.assessmentId}`}
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft size={18} className="shrink-0" />
                Assessment
              </Link>

              <Link
                to="/student/results"
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Award size={19} className="shrink-0 text-amber-600" />
                My Results
              </Link>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400">Keep learning. Keep improving.</p>
        </div>
      </section>
    </div>
  );
}
