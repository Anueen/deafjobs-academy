import { useEffect, useState } from "react";

import {
  Trophy,
  Award,
  CheckCircle2,
  ChartColumn,
  RefreshCw,
  LoaderCircle,
  Search,
  AlertCircle,
  ClipboardList,
  BookOpen,
  FileText,
  GraduationCap,
} from "lucide-react";

import { getStudentResults } from "../../services/resultService";

import StudentResultCard from "./StudentResultCard";

const FILTERS = [
  { value: "all", label: "All", icon: Award },
  {
    value: "assignment",
    label: "Assignments",
    icon: ClipboardList,
  },
  {
    value: "homework",
    label: "Homework",
    icon: BookOpen,
  },
  {
    value: "test",
    label: "Tests",
    icon: FileText,
  },
  {
    value: "exam",
    label: "Exams",
    icon: GraduationCap,
  },
];

function StatCard({ icon: Icon, label, value, style }) {
  return (
    <div
      className={`flex min-w-0 flex-col items-center gap-2 rounded-2xl p-3 text-center sm:flex-row sm:gap-4 sm:p-5 ${style}`}
    >
      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/80 sm:size-14">
        <Icon size={25} />
      </div>

      <div className="min-w-0 sm:text-left">
        <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">{value}</p>

        <p className="mt-1 text-xs font-medium sm:text-sm">{label}</p>
      </div>
    </div>
  );
}

export default function StudentResultsList() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [type, setType] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function loadResults() {
      setLoading(true);
      setError("");

      try {
        const data = await getStudentResults({
          signal: controller.signal,
        });

        if (active) {
          setResults(data);
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setError(error.response?.data?.message || "Unable to load results.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadResults();

    return () => {
      active = false;
      controller.abort();
    };
  }, [refresh]);

  const passed = results.filter((result) => result.outcome === "pass").length;

  const validScores = results
    .filter((result) => result.percentage != null)
    .map((result) => Number(result.percentage))
    .filter(Number.isFinite);

  const average = validScores.length
    ? validScores.reduce((sum, value) => sum + value, 0) / validScores.length
    : null;

  const keyword = search.trim().toLowerCase();

  const filtered = results.filter((result) => {
    const matchesType = type === "all" || result.assessmentType === type;

    const matchesSearch =
      !keyword ||
      String(result.assessmentTitle ?? "")
        .toLowerCase()
        .includes(keyword);

    return matchesType && matchesSearch;
  });

  const resetFilters = () => {
    setType("all");
    setSearch("");
  };

  return (
    <div className="space-y-5">
      {/* PAGE HEADER */}

      <section className="rounded-3xl border border-amber-100 bg-linear-to-br from-amber-50 to-orange-50 p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold text-amber-950 sm:text-3xl">My Results</h1>

            <p className="mt-2 text-sm leading-relaxed text-amber-800">
              See your marks and keep improving.
            </p>

            <p className="mt-2 text-xs text-amber-700">Only published results appear here.</p>
          </div>

          <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 sm:size-20">
            <Trophy size={38} />
          </div>
        </div>
      </section>

      {/* SUMMARY STATISTICS */}

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <StatCard
          icon={Award}
          label="Results"
          value={loading || error ? "—" : results.length}
          style="bg-indigo-50 text-indigo-700"
        />

        <StatCard
          icon={CheckCircle2}
          label="Passed"
          value={loading || error ? "—" : passed}
          style="bg-emerald-50 text-emerald-700"
        />

        <StatCard
          icon={ChartColumn}
          label="Average"
          value={loading || error || average === null ? "—" : `${average.toFixed(1)}%`}
          style="bg-orange-50 text-orange-700"
        />
      </div>

      <p className="px-1 text-xs text-slate-500">
        Summary based on your latest 200 published results.
      </p>

      {/* SEARCH AND FILTERS */}

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="relative min-w-0 flex-1">
            <Search size={20} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />

            <input
              type="search"
              aria-label="Search results"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search results..."
              className="w-full rounded-xl border border-slate-200 py-3 pr-3 pl-10 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => setRefresh((value) => value + 1)}
            aria-label="Refresh results"
            className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-slate-600 hover:bg-slate-50 disabled:opacity-50 sm:px-4"
          >
            <RefreshCw size={19} className={loading ? "animate-spin" : ""} />

            <span className="hidden text-sm font-semibold sm:inline">Refresh</span>
          </button>
        </div>

        {/* CATEGORY FILTERS */}

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((filter) => {
            const Icon = filter.icon;

            const active = type === filter.value;

            return (
              <button
                key={filter.value}
                type="button"
                aria-pressed={active}
                onClick={() => setType(filter.value)}
                className={`flex min-h-10 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <Icon size={17} />

                {filter.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* RESULTS CONTENT */}

      {loading ? (
        <div
          role="status"
          className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white py-16"
        >
          <LoaderCircle size={32} className="animate-spin text-indigo-600" />

          <p className="text-sm text-slate-500">Loading your results...</p>
        </div>
      ) : error ? (
        <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-5">
          <div className="flex items-start gap-3 text-red-700">
            <AlertCircle size={24} className="shrink-0" />

            <div>
              <h2 className="font-bold">Unable to load results</h2>

              <p className="mt-1 text-sm">{error}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRefresh((value) => value + 1)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700"
          >
            <RefreshCw size={17} />
            Try Again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-12">
          <div className="flex size-20 items-center justify-center rounded-3xl bg-amber-50 text-amber-500">
            <Award size={42} />
          </div>

          <h2 className="mt-5 text-lg font-bold text-slate-900">
            {results.length ? "No matching results" : "No Results Yet"}
          </h2>

          <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
            {results.length
              ? "Try another search or assessment type."
              : "Your results will appear here after your teacher publishes them."}
          </p>

          {results.length > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-700"
            >
              Show All Results
            </button>
          )}
        </div>
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">Published Results</h2>

            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              {filtered.length} results
            </span>
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-2 2xl:grid-cols-3">
            {filtered.map((result) => (
              <StudentResultCard key={result.id} result={result} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
