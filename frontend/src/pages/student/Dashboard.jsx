import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  FileText,
  CheckCircle2,
  GraduationCap,
  Trophy,
  CalendarDays,
  Clock,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Sparkles,
  ChevronRight,
} from "lucide-react";

import { Link } from "react-router-dom";
import {
  isPendingTask,
  isCompletedTask,
  getAssessmentAction,
  getResultStatusLabel,
} from "../../utils/studentAssessmentStatus";
import { useAuth } from "../../hooks/useAuth";
import useStudentAssessments from "../../hooks/useStudentAssessments";

const ACTIVITIES = [
  {
    type: "assignment",
    name: "Assignments",
    description: "Practice English",
    path: "/student/assignments",
    icon: ClipboardList,
    background: "bg-indigo-50",
    color: "text-indigo-700",
    iconStyle: "bg-indigo-600 text-white",
    border: "border-indigo-100",
  },
  {
    type: "homework",
    name: "Homework",
    description: "Upload your work",
    path: "/student/homework",
    icon: BookOpen,
    background: "bg-orange-50",
    color: "text-orange-700",
    iconStyle: "bg-orange-500 text-white",
    border: "border-orange-100",
  },
  {
    type: "test",
    name: "Tests",
    description: "Check your learning",
    path: "/student/tests",
    icon: FileText,
    background: "bg-cyan-50",
    color: "text-cyan-700",
    iconStyle: "bg-cyan-600 text-white",
    border: "border-cyan-100",
  },
  {
    type: "exam",
    name: "Exams",
    description: "Show what you know",
    path: "/student/exams",
    icon: GraduationCap,
    background: "bg-purple-50",
    color: "text-purple-700",
    iconStyle: "bg-purple-600 text-white",
    border: "border-purple-100",
  },
];

function formatDate(value) {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not scheduled";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ActivityCard({ activity, count }) {
  const Icon = activity.icon;

  return (
    <Link
      to={activity.path}
      className={`group flex min-w-0 flex-col
        rounded-2xl border p-4 transition-all
        hover:-translate-y-0.5 hover:shadow-md
        focus-visible:outline-2
        focus-visible:outline-indigo-600
        sm:p-5
        ${activity.background} ${activity.border}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={`flex size-11 shrink-0 items-center
            justify-center rounded-xl sm:size-12
            ${activity.iconStyle}`}
        >
          <Icon size={25} strokeWidth={1.8} />
        </div>

        <span
          className={`text-3xl font-bold
            tabular-nums ${activity.color}`}
        >
          {count}
        </span>
      </div>

      <div className="mt-3">
        <h2
          className={`break-words text-base font-bold
            sm:text-lg ${activity.color}`}
        >
          {activity.name}
        </h2>

        <p className="mt-1 text-xs text-slate-600 sm:text-sm">
          {count === 0
            ? "No pending tasks"
            : `${count} pending ${count === 1 ? "task" : "tasks"}`}{" "}
        </p>
      </div>

      <div
        className={`mt-3 flex items-center
          justify-between gap-2 border-t
          border-black/5 pt-3 text-xs
          font-semibold ${activity.color}`}
      >
        <span>View Tasks</span>

        <ArrowRight
          size={17}
          className="shrink-0 transition-transform
            group-hover:translate-x-1"
        />
      </div>
    </Link>
  );
}

function TaskCard({ assessment, upcoming = false }) {
  const activity = ACTIVITIES.find((item) => item.type === assessment.type) || ACTIVITIES[0];

  const Icon = activity.icon;

  return (
    <article
      className="flex flex-col gap-4 rounded-2xl border
        border-slate-200 bg-white p-4 transition-shadow
        hover:shadow-sm sm:flex-row sm:items-center sm:p-5"
    >
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <div
          className={`flex size-12 shrink-0 items-center
            justify-center rounded-2xl
            ${activity.background} ${activity.color}`}
        >
          <Icon size={24} />
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={`text-xs font-semibold
              ${activity.color}`}
          >
            {activity.name}
          </p>

          <h3 className="mt-1 break-words font-bold text-slate-900">{assessment.title}</h3>

          <div
            className="mt-2 flex flex-wrap items-center
              gap-x-4 gap-y-2 text-xs text-slate-500"
          >
            <span className="flex items-center gap-1.5">
              <CalendarDays size={14} />

              {upcoming ? "Opens: " : "Due: "}

              {formatDate(upcoming ? assessment.startAt : assessment.endAt)}
            </span>

            {assessment.settings?.durationMinutes != null && (
              <span className="flex items-center gap-1.5">
                <Clock size={14} />
                {assessment.settings.durationMinutes} min
              </span>
            )}

            {assessment.totalMarks != null && <span>{assessment.totalMarks} marks</span>}
          </div>
        </div>
      </div>

      <Link
        to={`/student/assessments/${assessment.id}`}
        className={`flex min-h-11 shrink-0 items-center
          justify-center gap-2 rounded-xl px-5 py-3
          text-sm font-semibold transition-colors
          ${
            upcoming
              ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
              : "bg-indigo-600 text-white hover:bg-indigo-700"
          }`}
      >
        {getAssessmentAction(assessment)}

        <ChevronRight size={17} />
      </Link>
    </article>
  );
}

function CompletedTaskCard({ assessment }) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-green-200 bg-white p-4 sm:flex-row sm:items-center sm:p-5">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-green-600">
          <CheckCircle2 size={26} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-green-700">Completed</p>

          <h3 className="mt-1 break-words font-bold text-slate-900">{assessment.title}</h3>

          <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
            <span>
              {assessment.attemptsUsed}/{assessment.settings?.maxAttempts ?? 1} attempts used
            </span>

            <span className="font-semibold text-green-700">{getResultStatusLabel(assessment)}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {assessment.canStart && (
          <Link
            to={`/student/assessments/${assessment.id}`}
            className="flex min-h-11 items-center justify-center rounded-xl border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            Try Again
          </Link>
        )}

        <Link
          to={
            assessment.canViewResult ? "/student/results" : `/student/assessments/${assessment.id}`
          }
          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-green-50 px-4 py-2 text-sm font-semibold text-green-700 hover:bg-green-100"
        >
          {assessment.canViewResult ? "View Results" : "View Status"}

          <ChevronRight size={17} />
        </Link>
      </div>
    </article>
  );
}

function EmptyTasks({ upcoming = false }) {
  return (
    <div
      className="flex flex-col items-center rounded-3xl
        border border-dashed border-slate-200 bg-white
        px-6 py-10 text-center"
    >
      <div
        className="flex size-16 items-center justify-center
          rounded-full bg-indigo-50 text-indigo-500"
      >
        {upcoming ? <CalendarDays size={30} /> : <ClipboardList size={30} />}
      </div>

      <h3 className="mt-4 font-bold text-slate-800">
        {upcoming ? "No upcoming tasks" : "No open tasks right now"}
      </h3>

      <p className="mt-1 text-sm text-slate-500">Your teacher will add new tasks here.</p>
    </div>
  );
}

export default function Dashboard() {
  const { profile } = useAuth();

  const { assessments, loading, error, refresh } = useStudentAssessments();

  const firstName = profile?.name?.trim().split(/\s+/)[0] || "Student";

  const available = assessments
    .filter(isPendingTask)
    .sort((a, b) => new Date(a.endAt).getTime() - new Date(b.endAt).getTime());

  const completed = assessments
    .filter(isCompletedTask)
    .sort((a, b) => new Date(b.endAt).getTime() - new Date(a.endAt).getTime());

  const awaitingSubmission = assessments.filter(
    (assessment) => assessment.completionStatus === "awaiting_submission",
  );
  const upcoming = assessments
    .filter((assessment) => assessment.availability === "upcoming")
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-6">
      {/* WELCOME */}

      <section
        className="relative overflow-hidden rounded-3xl
          bg-linear-to-br from-indigo-700 via-indigo-600
          to-violet-600 p-5 text-white sm:px-8 sm:py-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute
            -right-16 -top-24 size-72 rounded-full
            border-40 border-white/5"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute
            -bottom-24 right-24 size-56 rounded-full
            bg-white/5"
        />

        <div className="relative flex items-center justify-between gap-4">
          <div>
            <div
              className="mb-3 inline-flex items-center
                gap-2 rounded-full bg-white/15
                px-3 py-1.5 text-xs font-medium"
            >
              <Sparkles size={15} />
              Let's learn English
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Hi, {firstName}! 👋</h1>

            <p className="mt-2 text-sm text-indigo-100 sm:text-base">Let's learn English today!</p>

            {!loading && !error && (
              <div className="mt-3 flex flex-wrap gap-2">
                <span
                  className="rounded-xl bg-white/15
                    px-4 py-2 text-sm font-semibold"
                >
                  {available.length} Pending Tasks
                </span>
                <span className="rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold">
                  {completed.length} Completed
                </span>
                <span
                  className="rounded-xl bg-white/15
                    px-4 py-2 text-sm font-semibold"
                >
                  {upcoming.length} Upcoming
                </span>
              </div>
            )}
          </div>

          <div
            aria-hidden="true"
            className="hidden size-24 shrink-0 rotate-6
              items-center justify-center rounded-4xl
              border border-white/20 bg-white/10 sm:flex"
          >
            <GraduationCap size={56} strokeWidth={1.5} />
          </div>
        </div>
      </section>

      {/* LOADING */}

      {loading ? (
        <div
          role="status"
          className="flex min-h-64 flex-col items-center
            justify-center gap-3"
        >
          <LoaderCircle size={32} className="animate-spin text-indigo-600" />

          <p className="text-sm text-slate-500">Loading your tasks...</p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200
            bg-red-50 p-5 text-red-700"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={20} />

            <p className="font-medium">{error}</p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="mt-4 rounded-xl bg-red-100
              px-4 py-2 text-sm font-semibold"
          >
            Try Again
          </button>
        </div>
      ) : (
        <>
          {/* COMPLETED TASKS */}

          {completed.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Completed Tasks</h2>

                  <p className="mt-1 text-sm text-slate-500">Tasks you have already submitted.</p>
                </div>

                <span className="rounded-xl bg-green-100 px-3 py-2 text-sm font-bold text-green-700">
                  {completed.length}
                </span>
              </div>

              <div className="space-y-3">
                {completed.map((assessment) => (
                  <CompletedTaskCard key={assessment.id} assessment={assessment} />
                ))}
              </div>
            </section>
          )}

          {/* AWAITING SUBMISSION */}

          {awaitingSubmission.length > 0 && (
            <section className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Awaiting Submission</h2>

                <p className="mt-1 text-sm text-slate-500">
                  These attempts are awaiting final submission.
                </p>
              </div>

              {awaitingSubmission.map((assessment) => (
                <TaskCard key={assessment.id} assessment={assessment} />
              ))}
            </section>
          )}
          {/* ACTIVITIES */}

          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Choose an activity</h2>

              <p className="mt-1 text-sm text-slate-500">Select a task type below.</p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              {ACTIVITIES.map((activity) => (
                <ActivityCard
                  key={activity.type}
                  activity={activity}
                  count={available.filter((assessment) => assessment.type === activity.type).length}
                />
              ))}
            </div>
          </section>

          {/* TASKS AND LEARNING */}

          <div
            className="grid items-start gap-5
              xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
          >
            {/* LEFT COLUMN - OPEN TASKS */}

            <section className="min-w-0 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Pending Tasks</h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Start or continue your unfinished tasks.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={refresh}
                  aria-label="Refresh tasks"
                  className="flex size-11 shrink-0
                    items-center justify-center rounded-xl
                    border border-slate-200 bg-white
                    text-slate-600 hover:bg-indigo-50
                    hover:text-indigo-600"
                >
                  <RefreshCw size={19} />
                </button>
              </div>

              {available.length > 0 ? (
                <div className="space-y-3">
                  {available.map((assessment) => (
                    <TaskCard key={assessment.id} assessment={assessment} />
                  ))}
                </div>
              ) : (
                <EmptyTasks />
              )}
            </section>

            {/* RIGHT COLUMN - MY LEARNING */}

            <aside className="min-w-0 space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">My Learning</h2>

                <p className="mt-1 text-sm text-slate-500">Results and upcoming tasks.</p>
              </div>

              {/* RESULTS CARD */}

              <Link
                to="/student/results"
                className="group block rounded-2xl
                  border border-amber-200 bg-amber-50
                  p-5 transition-colors
                  hover:bg-amber-100"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex size-12 shrink-0
                      items-center justify-center
                      rounded-xl bg-amber-400
                      text-amber-950"
                  >
                    <Trophy size={27} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-bold text-amber-950">My Results</h3>

                    <p className="mt-1 text-xs text-amber-800">See your marks and feedback.</p>
                  </div>
                </div>

                <div
                  className="mt-4 flex items-center
                    justify-between rounded-xl
                    bg-amber-100 px-4 py-3
                    text-sm font-semibold text-amber-900"
                >
                  View Results
                  <ArrowRight
                    size={18}
                    className="transition-transform
                      group-hover:translate-x-1"
                  />
                </div>
              </Link>

              {/* UPCOMING TASKS */}

              <section
                className="rounded-2xl border
                  border-slate-200 bg-white p-5"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex size-11 shrink-0
                      items-center justify-center
                      rounded-xl bg-indigo-50
                      text-indigo-600"
                  >
                    <CalendarDays size={23} />
                  </div>

                  <div className="flex-1">
                    <h3 className="font-bold text-slate-900">Coming Soon</h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {upcoming.length} upcoming {upcoming.length === 1 ? "task" : "tasks"}
                    </p>
                  </div>
                </div>

                {upcoming.length > 0 ? (
                  <div className="mt-4 divide-y divide-slate-100">
                    {upcoming.map((assessment) => (
                      <Link
                        key={assessment.id}
                        to={`/student/assessments/${assessment.id}`}
                        className="group flex items-center
                          gap-3 py-4 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p
                            className="break-words text-sm
                              font-semibold text-slate-800
                              group-hover:text-indigo-600"
                          >
                            {assessment.title}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            Opens: {formatDate(assessment.startAt)}
                          </p>
                        </div>

                        <ChevronRight size={18} className="shrink-0 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">No upcoming tasks.</p>
                )}
              </section>
            </aside>
          </div>

          {/* UPCOMING TASKS */}

          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Coming Soon</h2>

              <p className="mt-1 text-sm text-slate-500">Your upcoming tasks.</p>
            </div>

            {upcoming.length ? (
              <div className="space-y-3">
                {upcoming.map((assessment) => (
                  <TaskCard key={assessment.id} assessment={assessment} upcoming />
                ))}
              </div>
            ) : (
              <EmptyTasks upcoming />
            )}
          </section>
        </>
      )}
    </div>
  );
}
