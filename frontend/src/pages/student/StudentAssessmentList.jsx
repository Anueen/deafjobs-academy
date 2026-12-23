import { useState } from "react";

import {
  Search,
  RefreshCw,
  LoaderCircle,
  ClipboardList,
  PlayCircle,
  CalendarClock,
  Archive,
  AlertCircle,
} from "lucide-react";

import useStudentAssessments from "../../hooks/useStudentAssessments";

import StudentAssessmentCard from "../../components/student/StudentAssessmentCard";

import { STUDENT_ASSESSMENT_TYPES } from "../../constants/studentAssessment";

const PAGE_THEMES = {
  assignment: {
    description: "Practice and improve your English.",
    background: "bg-indigo-50",
    border: "border-indigo-100",
    text: "text-indigo-800",
    icon: "bg-indigo-100 text-indigo-600",
    button: "bg-indigo-600 text-white",
  },

  homework: {
    description: "Complete and upload your work.",
    background: "bg-orange-50",
    border: "border-orange-100",
    text: "text-orange-800",
    icon: "bg-orange-100 text-orange-600",
    button: "bg-orange-600 text-white",
  },

  test: {
    description: "Check what you have learned.",
    background: "bg-cyan-50",
    border: "border-cyan-100",
    text: "text-cyan-800",
    icon: "bg-cyan-100 text-cyan-700",
    button: "bg-cyan-700 text-white",
  },

  exam: {
    description: "Show what you have learned.",
    background: "bg-purple-50",
    border: "border-purple-100",
    text: "text-purple-800",
    icon: "bg-purple-100 text-purple-600",
    button: "bg-purple-600 text-white",
  },
};

const FILTERS = [
  { value: "all", label: "All" },
  { value: "available", label: "Open Now" },
  { value: "upcoming", label: "Coming Soon" },
  { value: "ended", label: "Ended" },
];

function matchesAvailability(assessment, filter) {
  if (filter === "all") return true;

  if (filter === "ended") {
    return ["expired", "closed"].includes(assessment.availability);
  }

  return assessment.availability === filter;
}

function AssessmentSection({ title, description, icon: Icon, iconColor, assessments }) {
  if (!assessments.length) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <div
          className={`flex size-11 shrink-0
            items-center justify-center rounded-xl
            ${iconColor}`}
        >
          <Icon size={23} />
        </div>

        <div className="flex-1">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>

          <p className="text-sm text-slate-500">{description}</p>
        </div>

        <span
          className="rounded-xl bg-slate-100
            px-3 py-1.5 text-sm font-bold text-slate-600"
        >
          {assessments.length}
        </span>
      </div>

      <div className="grid items-stretch gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {assessments.map((assessment) => (
          <StudentAssessmentCard key={assessment.id} assessment={assessment} />
        ))}
      </div>
    </section>
  );
}

export default function StudentAssessmentList({ type = "assignment" }) {
  return <AssessmentListContent key={type} type={type} />;
}

function AssessmentListContent({ type }) {
  const config = STUDENT_ASSESSMENT_TYPES[type] || STUDENT_ASSESSMENT_TYPES.assignment;

  const theme = PAGE_THEMES[type] || PAGE_THEMES.assignment;

  const Icon = config.icon;

  const { assessments, loading, error, refresh } = useStudentAssessments();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const pageName = type === "exam" ? "Exams" : config.plural;

  const typeAssessments = assessments.filter((assessment) => assessment.type === type);

  const availableCount = typeAssessments.filter(
    (assessment) => assessment.availability === "available",
  ).length;

  const upcomingCount = typeAssessments.filter(
    (assessment) => assessment.availability === "upcoming",
  ).length;

  const query = search.trim().toLowerCase();

  const filteredAssessments = typeAssessments.filter((assessment) => {
    const matchesSearch = `${assessment.title || ""} ${assessment.description || ""}`
      .toLowerCase()
      .includes(query);

    return matchesSearch && matchesAvailability(assessment, filter);
  });

  const available = filteredAssessments
    .filter((assessment) => assessment.availability === "available")
    .sort((a, b) => new Date(a.endAt).getTime() - new Date(b.endAt).getTime());

  const upcoming = filteredAssessments
    .filter((assessment) => assessment.availability === "upcoming")
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

  const ended = filteredAssessments
    .filter((assessment) => ["expired", "closed"].includes(assessment.availability))
    .sort((a, b) => new Date(b.endAt).getTime() - new Date(a.endAt).getTime());

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-6">
      {/* PAGE HEADER */}

      <section
        className={`rounded-3xl border p-5
          sm:p-7 ${theme.background} ${theme.border}`}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1
              className={`text-2xl font-bold
                tracking-tight sm:text-3xl ${theme.text}`}
            >
              My {pageName}
            </h1>

            <p className={`mt-2 text-sm ${theme.text}`}>{theme.description}</p>

            {!loading && !error && (
              <div className="mt-4 flex flex-wrap gap-2">
                <span
                  className="inline-flex items-center gap-2
                    rounded-xl bg-white px-3 py-2
                    text-sm font-semibold text-green-700"
                >
                  <PlayCircle size={17} />
                  {availableCount} Open Now
                </span>

                <span
                  className="inline-flex items-center gap-2
                    rounded-xl bg-white px-3 py-2
                    text-sm font-semibold text-blue-700"
                >
                  <CalendarClock size={17} />
                  {upcomingCount} Coming Soon
                </span>
              </div>
            )}
          </div>

          <div
            aria-hidden="true"
            className={`hidden size-24 shrink-0
              items-center justify-center rounded-3xl
              sm:flex ${theme.icon}`}
          >
            <Icon size={48} strokeWidth={1.6} />
          </div>
        </div>
      </section>

      {/* SEARCH AND REFRESH */}

      <div className="flex items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <Search
            size={20}
            className="pointer-events-none absolute
              top-1/2 left-4 -translate-y-1/2
              text-slate-400"
          />

          <input
            type="search"
            aria-label={`Search ${pageName.toLowerCase()}`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Find ${pageName.toLowerCase()}...`}
            className="min-h-12 w-full rounded-xl
              border border-slate-200 bg-white
              py-3 pr-4 pl-12 text-sm text-slate-800
              outline-none focus:border-indigo-500
              focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          aria-label="Refresh tasks"
          className="flex size-12 shrink-0 items-center
            justify-center rounded-xl border
            border-slate-200 bg-white text-slate-600
            hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {/* FILTERS */}

      <div aria-label="Filter tasks" className="flex flex-wrap gap-2">
        {FILTERS.map((item) => {
          const count = typeAssessments.filter((assessment) =>
            matchesAvailability(assessment, item.value),
          ).length;

          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
              className={`min-h-11 rounded-xl border
                px-4 py-2.5 text-sm font-semibold
                transition
                ${
                  filter === item.value
                    ? `border-transparent ${theme.button}`
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                }`}
            >
              {item.label}

              {!loading && !error && ` (${count})`}
            </button>
          );
        })}
      </div>

      {/* LOADING */}

      {loading ? (
        <div
          role="status"
          className="flex min-h-56 flex-col
            items-center justify-center gap-3
            rounded-2xl border border-slate-200 bg-white"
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
          <div className="flex items-center gap-3">
            <AlertCircle size={22} />

            <p className="text-sm font-medium">{error}</p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="mt-4 rounded-xl bg-red-100
              px-4 py-3 text-sm font-semibold"
          >
            Try Again
          </button>
        </div>
      ) : filteredAssessments.length === 0 ? (
        <div
          className="rounded-3xl border border-dashed
            border-slate-300 bg-white px-6 py-12
            text-center"
        >
          <div
            className={`mx-auto flex size-20
              items-center justify-center rounded-3xl
              ${theme.icon}`}
          >
            <ClipboardList size={38} />
          </div>

          <h3 className="mt-5 text-lg font-bold text-slate-800">No tasks found</h3>

          <p className="mt-2 text-sm text-slate-500">
            {search || filter !== "all"
              ? "Try another search or filter."
              : "Your teacher will add new tasks here."}
          </p>

          {(search || filter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
              className="mt-5 rounded-xl bg-indigo-50
                px-5 py-3 text-sm font-semibold
                text-indigo-700"
            >
              Show All Tasks
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {/* OPEN NOW */}

          <AssessmentSection
            title="Open Now"
            description="You can open these tasks now."
            icon={PlayCircle}
            iconColor="bg-green-100 text-green-700"
            assessments={available}
          />

          {/* COMING SOON */}

          <AssessmentSection
            title="Coming Soon"
            description="These tasks will open later."
            icon={CalendarClock}
            iconColor="bg-blue-100 text-blue-700"
            assessments={upcoming}
          />

          {/* ENDED */}

          <AssessmentSection
            title="Ended"
            description="These tasks are no longer open."
            icon={Archive}
            iconColor="bg-slate-100 text-slate-600"
            assessments={ended}
          />
        </div>
      )}
    </div>
  );
}
