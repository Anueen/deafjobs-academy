import { useState } from "react";

import {
  Search,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  ClipboardList,
  CheckCircle2,
  CalendarDays,
  Clock,
  Inbox,
  X,
} from "lucide-react";

import useStudentAssessments from "../../hooks/useStudentAssessments";

import StudentAssessmentCard from "../../components/student/StudentAssessmentCard";

import { STUDENT_ASSESSMENT_TYPES } from "../../constants/studentAssessment";

import {
  getAssessmentStatus,
  isPendingTask,
  isCompletedTask,
} from "../../utils/studentAssessmentStatus";

/* PAGE CONFIGURATION */

const PAGE_CONFIG = {
  assignment: {
    title: "Assignments",
    description: "Practice English and improve your skills.",
    color: "bg-indigo-100 text-indigo-700",
  },

  homework: {
    title: "Homework",
    description: "Complete and submit your homework.",
    color: "bg-orange-100 text-orange-700",
  },

  test: {
    title: "Tests",
    description: "Check your learning and understanding.",
    color: "bg-cyan-100 text-cyan-700",
  },

  exam: {
    title: "Exams",
    description: "Complete your exams and track your results.",
    color: "bg-purple-100 text-purple-700",
  },
};

/* FILTER CONFIGURATION */

const FILTERS = [
  {
    value: "all",
    label: "All",
  },
  {
    value: "pending",
    label: "Pending",
  },
  {
    value: "in_progress",
    label: "In Progress",
  },
  {
    value: "completed",
    label: "Completed",
  },
  {
    value: "upcoming",
    label: "Upcoming",
  },
  {
    value: "awaiting_submission",
    label: "Awaiting Submission",
  },
  {
    value: "ended",
    label: "Ended",
  },
];

/* FILTER LOGIC */

function matchesFilter(assessment, filter) {
  const status = getAssessmentStatus(assessment);

  switch (filter) {
    case "pending":
      return status === "available";

    case "in_progress":
      return status === "in_progress";

    case "completed":
      return status === "completed";

    case "upcoming":
      return status === "upcoming";

    case "awaiting_submission":
      return status === "awaiting_submission";

    case "ended":
      return ["missed", "expired", "closed"].includes(status);

    default:
      return true;
  }
}

/* STATISTIC CARD */

function SummaryCard({ title, count, icon: Icon, color, selected, onClick, loading }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`min-w-0 rounded-2xl border bg-white
        p-3 text-left transition-all sm:p-4
        ${
          selected
            ? "border-indigo-400 ring-2 ring-indigo-100"
            : "border-slate-200 hover:border-indigo-200"
        }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={`flex size-10 shrink-0
            items-center justify-center rounded-xl
            ${color}`}
        >
          <Icon size={21} />
        </div>

        {loading ? (
          <div className="h-7 w-8 animate-pulse rounded bg-slate-100" />
        ) : (
          <span className="text-2xl font-bold tabular-nums text-slate-900">{count}</span>
        )}
      </div>

      <p className="mt-3 text-xs font-semibold text-slate-600 sm:text-sm">{title}</p>
    </button>
  );
}

/* EMPTY STATE */

function EmptyState({ filter, search, onReset }) {
  const messages = {
    all: "No assessments yet.",
    pending: "No pending tasks.",
    in_progress: "No tasks in progress.",
    completed: "No completed tasks yet.",
    upcoming: "No upcoming tasks.",
    awaiting_submission: "No tasks awaiting submission.",
    ended: "No ended tasks.",
  };

  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-14 text-center">
      <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-indigo-50 text-indigo-400">
        {filter === "pending" && !search ? (
          <CheckCircle2 size={38} strokeWidth={1.6} />
        ) : (
          <Inbox size={38} strokeWidth={1.6} />
        )}
      </div>

      <h2 className="mt-5 text-lg font-bold text-slate-900">
        {search ? "No matching tasks" : messages[filter]}
      </h2>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {search
          ? "Try searching with another assessment name."
          : filter === "pending"
            ? "You have no unstarted tasks in this category."
            : "Assessments will appear here when available."}
      </p>

      {(filter !== "all" || search) && (
        <button
          type="button"
          onClick={onReset}
          className="mt-5 rounded-xl bg-indigo-50 px-5 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
        >
          View All Tasks
        </button>
      )}
    </div>
  );
}

/* MAIN PAGE */

export default function StudentAssessmentList({ type }) {
  const { assessments, loading, error, refresh } = useStudentAssessments();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const config = PAGE_CONFIG[type] || PAGE_CONFIG.assignment;

  const Icon = STUDENT_ASSESSMENT_TYPES[type]?.icon || ClipboardList;

  /* CURRENT ASSESSMENT CATEGORY */

  const categoryAssessments = assessments.filter((assessment) => assessment.type === type);

  /* STUDENT-SPECIFIC COUNTS */

  const pendingCount = categoryAssessments.filter(
    (assessment) => getAssessmentStatus(assessment) === "available",
  ).length;

  const inProgressCount = categoryAssessments.filter(
    (assessment) => getAssessmentStatus(assessment) === "in_progress",
  ).length;

  const completedCount = categoryAssessments.filter(isCompletedTask).length;

  const upcomingCount = categoryAssessments.filter(
    (assessment) => getAssessmentStatus(assessment) === "upcoming",
  ).length;

  const awaitingCount = categoryAssessments.filter(
    (assessment) => getAssessmentStatus(assessment) === "awaiting_submission",
  ).length;

  const endedCount = categoryAssessments.filter((assessment) =>
    matchesFilter(assessment, "ended"),
  ).length;

  const counts = {
    all: categoryAssessments.length,
    pending: pendingCount,
    in_progress: inProgressCount,
    completed: completedCount,
    upcoming: upcomingCount,
    awaiting_submission: awaitingCount,
    ended: endedCount,
  };

  /* SEARCH AND FILTER */

  const searchTerm = search.trim().toLowerCase();

  const filteredAssessments = categoryAssessments
    .filter((assessment) => {
      const matchesSearch =
        !searchTerm ||
        String(assessment.title ?? "")
          .toLowerCase()
          .includes(searchTerm) ||
        String(assessment.description ?? "")
          .toLowerCase()
          .includes(searchTerm);

      return matchesSearch && matchesFilter(assessment, filter);
    })
    .sort((first, second) => {
      const priority = {
        in_progress: 0,
        available: 1,
        awaiting_submission: 2,
        upcoming: 3,
        completed: 4,
        missed: 5,
        expired: 5,
        closed: 5,
      };

      const firstPriority = priority[getAssessmentStatus(first)] ?? 6;

      const secondPriority = priority[getAssessmentStatus(second)] ?? 6;

      if (firstPriority !== secondPriority) {
        return firstPriority - secondPriority;
      }

      return Date.parse(String(first.endAt)) - Date.parse(String(second.endAt));
    });

  const resetFilters = () => {
    setSearch("");
    setFilter("all");
  };

  return (
    <div className="mx-auto min-w-0 max-w-7xl space-y-5">
      {/* PAGE HEADER */}

      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex size-13 shrink-0
              items-center justify-center rounded-2xl
              ${config.color}`}
          >
            <Icon size={28} strokeWidth={1.8} />
          </div>

          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{config.title}</h1>

            <p className="mt-1 text-sm text-slate-500">{config.description}</p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={refresh}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </section>

      {/* SUMMARY CARDS */}

      {!error && (
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryCard
            title="Pending"
            count={pendingCount}
            icon={ClipboardList}
            color="bg-indigo-100 text-indigo-600"
            selected={filter === "pending"}
            onClick={() => setFilter("pending")}
            loading={loading}
          />

          <SummaryCard
            title="In Progress"
            count={inProgressCount}
            icon={Clock}
            color="bg-amber-100 text-amber-600"
            selected={filter === "in_progress"}
            onClick={() => setFilter("in_progress")}
            loading={loading}
          />

          <SummaryCard
            title="Completed"
            count={completedCount}
            icon={CheckCircle2}
            color="bg-green-100 text-green-600"
            selected={filter === "completed"}
            onClick={() => setFilter("completed")}
            loading={loading}
          />

          <SummaryCard
            title="Upcoming"
            count={upcomingCount}
            icon={CalendarDays}
            color="bg-blue-100 text-blue-600"
            selected={filter === "upcoming"}
            onClick={() => setFilter("upcoming")}
            loading={loading}
          />
        </section>
      )}

      {/* AWAITING SUBMISSION NOTICE */}

      {!loading && !error && awaitingCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-3">
            <AlertCircle size={22} className="shrink-0 text-amber-600" />

            <div>
              <p className="text-sm font-semibold text-amber-900">Awaiting Submission</p>

              <p className="mt-1 text-xs text-amber-700">
                {awaitingCount} {awaitingCount === 1 ? "task requires" : "tasks require"} a
                submission status check.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFilter("awaiting_submission")}
            className="rounded-lg bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-800"
          >
            View Tasks
          </button>
        </div>
      )}

      {/* SEARCH AND FILTERS */}

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative">
          <Search
            size={19}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            aria-label="Search assessments"
            placeholder={`Search ${config.title.toLowerCase()}...`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-12 pr-12 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          />

          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => {
            const active = filter === item.value;

            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item.value)}
                className={`inline-flex min-h-10 items-center
                  gap-2 rounded-xl px-3 py-2 text-xs
                  font-semibold transition-colors sm:text-sm
                  ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
              >
                {item.label}

                {!loading && !error && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-xs
                      ${active ? "bg-white/20 text-white" : "bg-white text-slate-500"}`}
                  >
                    {counts[item.value]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* LOADING STATE */}

      {loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3">
          <LoaderCircle size={32} className="animate-spin text-indigo-600" />

          <p className="text-sm font-medium text-slate-500">Loading your tasks...</p>
        </div>
      ) : error ? (
        /* ERROR STATE */

        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle size={36} className="mx-auto text-red-500" />

          <h2 className="mt-4 font-bold text-red-900">Unable to load tasks</h2>

          <p className="mt-2 text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={refresh}
            className="mt-5 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      ) : filteredAssessments.length === 0 ? (
        /* EMPTY STATE */

        <EmptyState filter={filter} search={searchTerm} onReset={resetFilters} />
      ) : (
        /* ASSESSMENT CARDS */

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-500">
              Showing {filteredAssessments.length} of {categoryAssessments.length} tasks
            </p>

            <p className="text-xs text-slate-400">
              {categoryAssessments.filter(isPendingTask).length} unfinished
            </p>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {filteredAssessments.map((assessment) => (
              <StudentAssessmentCard key={assessment.id} assessment={assessment} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
