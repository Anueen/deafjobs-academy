import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Award,
  CheckCircle2,
  ChartColumn,
  RefreshCw,
  LoaderCircle,
  Search,
} from "lucide-react";

import {
  getStudentResults,
  getTeacherResults,
} from "../../services/resultService";

import ResultCard from "./ResultCard";

export default function ResultsList({
  teacher = false,
}) {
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
        const service = teacher
          ? getTeacherResults
          : getStudentResults;

        const data = await service({
          signal: controller.signal,
        });

        if (active) setResults(data);
      } catch (error) {
        if (
          active &&
          !controller.signal.aborted
        ) {
          setError(
            error.response?.data?.message ||
            "Unable to load results."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadResults();

    return () => {
      active = false;
      controller.abort();
    };
  }, [teacher, refresh]);

  const passed = results.filter(
    (result) => result.outcome === "pass"
  ).length;

  const average = results.length
    ? results.reduce(
        (sum, result) =>
          sum + Number(result.percentage),
        0
      ) / results.length
    : 0;

  const filtered = useMemo(() => {
    const keyword =
      search.trim().toLowerCase();

    return results.filter((result) => {
      const matchesType =
        type === "all" ||
        result.assessmentType === type;

      const matchesSearch =
        !keyword ||
        String(result.assessmentTitle)
          .toLowerCase()
          .includes(keyword) ||
        String(result.studentName ?? "")
          .toLowerCase()
          .includes(keyword);

      return matchesType && matchesSearch;
    });
  }, [results, type, search]);

  const stats = [
    {
      label: "Published Results",
      value: results.length,
      icon: Award,
      color: "bg-indigo-100 text-indigo-600",
    },

    {
      label: "Passed Attempts",
      value: passed,
      icon: CheckCircle2,
      color: "bg-green-100 text-green-600",
    },

    {
      label: "Average Score",
      value: `${average.toFixed(1)}%`,
      icon: ChartColumn,
      color: "bg-blue-100 text-blue-600",
    },
  ];

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {teacher ? "Results" : "My Results"}
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {teacher
              ? "View published assessment results."
              : "View your marks and teacher feedback."}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Latest 200 published results.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() =>
            setRefresh((value) => value + 1)
          }
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold"
        >
          <RefreshCw
            size={18}
            className={
              loading ? "animate-spin" : ""
            }
          />

          Refresh
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div
                className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${stat.color}`}
              >
                <Icon size={24} />
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  {stat.label}
                </p>

                <p className="text-2xl font-bold">
                  {stat.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">

        <div className="relative">

          <Search
            size={18}
            className="absolute left-3 top-3 text-slate-400"
          />

          <input
            type="search"
            aria-label="Search results"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search results..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm"
          />
        </div>

        <select
          aria-label="Assessment type"
          value={type}
          onChange={(event) =>
            setType(event.target.value)
          }
          className="rounded-xl border border-slate-200 bg-white p-2.5 text-sm"
        >
          <option value="all">
            All Assessments
          </option>

          <option value="assignment">
            Assignments
          </option>

          <option value="homework">
            Homework
          </option>

          <option value="test">
            Tests
          </option>

          <option value="exam">
            Examinations
          </option>
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-3 py-16 text-slate-500">

          <LoaderCircle
            size={26}
            className="animate-spin text-indigo-600"
          />

          Loading results...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">

          <Award
            size={48}
            className="mx-auto text-slate-300"
          />

          <h3 className="mt-4 font-bold">
            No Results Found
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Published results will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">

          {filtered.map((result) => (
            <ResultCard
              key={result.id}
              result={result}
            />
          ))}
        </div>
      )}
    </div>
  );
}
