import { useEffect, useMemo, useRef, useState } from "react";

import {
  Files,
  Clock,
  ClipboardPen,
  CheckCircle2,
  Search,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Inbox,
  ChevronLeft,
  ChevronRight,
  Award,
  Send,
  X,
  SlidersHorizontal,
} from "lucide-react";

import { getSubmissions, gradeSubmission } from "../../services/submissionService";

import PublishResultModal from "../../components/assessment/PublishResultModal";

import SubmissionDetailsModal from "../../components/assessment/SubmissionDetailsModal";

import SubmissionCard, { SubmissionRow } from "../../components/assessment/SubmissionCard";

const TABLE_HEADERS = [
  "Student",
  "Assessment",
  "Marks",
  "Answered",
  "Submitted",
  "Status",
  "Actions",
];

const FILTER_CLASS = `
  min-h-10 w-full rounded-lg border border-slate-200
  bg-white px-3 text-sm text-slate-700 outline-none
  focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100
`;

export default function Submissions() {
  const [submissions, setSubmissions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const [refresh, setRefresh] = useState(0);
  const [processing, setProcessing] = useState(null);

  const [selected, setSelected] = useState(null);
  const [publishTarget, setPublishTarget] = useState(null);

  const processingRef = useRef(false);

  /* LOAD SUBMISSIONS */

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function loadSubmissions() {
      setLoading(true);
      setError("");

      try {
        const data = await getSubmissions({
          signal: controller.signal,
        });

        if (!Array.isArray(data)) {
          throw new Error("Invalid submission response.");
        }

        if (active) {
          setSubmissions(data);
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setError(error.response?.data?.message || error.message || "Unable to load submissions.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSubmissions();

    return () => {
      active = false;
      controller.abort();
    };
  }, [refresh]);

  /* STATISTICS */

  const stats = useMemo(() => {
    const pending = submissions.filter((item) => item.gradingStatus === "pending").length;

    const manualReview = submissions.filter(
      (item) => item.gradingStatus === "manual_review",
    ).length;

    const graded = submissions.filter((item) => item.gradingStatus === "graded").length;

    const published = submissions.filter((item) => item.resultStatus === "published").length;

    const readyToPublish = submissions.filter(
      (item) => item.gradingStatus === "graded" && item.resultStatus !== "published",
    ).length;

    return [
      {
        label: "Total Submissions",
        value: submissions.length,
        icon: Files,
        color: "bg-indigo-50 text-indigo-600",
        filter: "all",
      },
      {
        label: "Pending Grading",
        value: pending,
        icon: Clock,
        color: "bg-amber-50 text-amber-600",
        filter: "pending",
      },
      {
        label: "Manual Review",
        value: manualReview,
        icon: ClipboardPen,
        color: "bg-blue-50 text-blue-600",
        filter: "manual_review",
      },
      {
        label: "Graded",
        value: graded,
        icon: CheckCircle2,
        color: "bg-teal-50 text-teal-600",
        filter: "graded",
      },
      {
        label: "Ready to Publish",
        value: readyToPublish,
        icon: Send,
        color: "bg-purple-50 text-purple-600",
        filter: "ready_to_publish",
      },
      {
        label: "Published",
        value: published,
        icon: Award,
        color: "bg-emerald-50 text-emerald-600",
        filter: "published",
      },
    ];
  }, [submissions]);

  /* FILTER SUBMISSIONS */

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return submissions.filter((item) => {
      const matchesSearch =
        !keyword ||
        String(item.studentName || "")
          .toLowerCase()
          .includes(keyword) ||
        String(item.assessmentTitle || "")
          .toLowerCase()
          .includes(keyword);

      const matchesType = type === "all" || item.assessmentType === type;

      let matchesStatus = true;

      switch (status) {
        case "published":
          matchesStatus = item.resultStatus === "published";
          break;

        case "ready_to_publish":
          matchesStatus = item.gradingStatus === "graded" && item.resultStatus !== "published";
          break;

        case "unpublished":
          matchesStatus = item.resultStatus !== "published";
          break;

        case "all":
          matchesStatus = true;
          break;

        default:
          matchesStatus = item.gradingStatus === status;
      }

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [submissions, search, type, status]);

  /* PAGINATION */

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const currentPage = Math.min(page, totalPages);

  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const hasFilters = search.trim() !== "" || type !== "all" || status !== "all";

  const busy = loading || Boolean(processing) || Boolean(selected) || Boolean(publishTarget);

  function clearFilters() {
    setSearch("");
    setType("all");
    setStatus("all");
    setPage(1);
  }

  function changeStatus(value) {
    setStatus(value);
    setPage(1);
  }

  function refreshSubmissions() {
    setRefresh((value) => value + 1);
  }

  /* AUTOMATIC GRADING */

  async function handleGrade(submission) {
    if (processingRef.current) return;

    processingRef.current = true;

    setProcessing(submission.id);
    setError("");
    setMessage("");

    try {
      const result = await gradeSubmission(submission.id);

      setMessage(
        result.result?.gradingStatus === "manual_review"
          ? "Automatic processing completed. Manual review is required."
          : "Submission graded successfully.",
      );

      refreshSubmissions();
    } catch (error) {
      setError(error.response?.data?.message || "Unable to grade submission.");
    } finally {
      processingRef.current = false;
      setProcessing(null);
    }
  }

  /* VIEW SUBMISSION */

  function handleView(submission) {
    setError("");
    setMessage("");
    setSelected(submission);
  }

  /* PUBLISH RESULT */

  function handlePublish(submission) {
    setError("");
    setMessage("");
    setPublishTarget(submission);
  }

  function getSubmissionProps(submission) {
    return {
      submission,
      onView: handleView,
      onGrade: handleGrade,
      onPublish: handlePublish,
      processing: processing === submission.id,
      busy,
    };
  }

  return (
    <div className="min-w-0 space-y-5">
      {/* PAGE HEADER */}

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Submissions</h1>

          <p className="mt-1 text-sm text-slate-500">
            Review, grade and publish student assessments.
          </p>

          <p className="mt-1 text-xs text-slate-400">Showing the latest 200 submissions.</p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={refreshSubmissions}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6">
        {stats.map((stat) => {
          const Icon = stat.icon;

          const active = status === stat.filter;

          return (
            <button
              key={stat.label}
              type="button"
              aria-pressed={active}
              onClick={() => changeStatus(stat.filter)}
              className={`rounded-xl border bg-white p-3 text-left transition sm:p-4 ${
                active
                  ? "border-indigo-300 ring-1 ring-indigo-100"
                  : "border-slate-200 hover:border-indigo-200"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${stat.color}`}
                >
                  <Icon size={19} />
                </div>

                <span className="text-2xl font-bold tabular-nums text-slate-900">{stat.value}</span>
              </div>

              <p className="mt-3 text-xs font-medium text-slate-500 sm:text-sm">{stat.label}</p>
            </button>
          );
        })}
      </div>

      {/* FEEDBACK */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={19} className="shrink-0" />

          <p className="flex-1">{error}</p>

          <button type="button" aria-label="Dismiss error" onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {message && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          <CheckCircle2 size={19} className="shrink-0" />

          <p className="flex-1">{message}</p>

          <button type="button" aria-label="Dismiss message" onClick={() => setMessage("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* MAIN CONTENT */}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* SECTION HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2">
            <h2 className="font-bold text-slate-900">All Submissions</h2>

            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600">
              {filtered.length}
            </span>
          </div>

          <span className="flex items-center gap-1.5 text-xs text-slate-400">
            <SlidersHorizontal size={15} />
            Manage assessments
          </span>
        </div>

        {/* SEARCH AND FILTERS */}

        <div className="space-y-3 border-b border-slate-100 p-4">
          <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_1fr_1fr]">
            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-3 text-slate-400"
              />

              <input
                type="search"
                value={search}
                aria-label="Search submissions"
                placeholder="Search student or assessment..."
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className={`${FILTER_CLASS} pl-9`}
              />
            </div>

            <select
              value={type}
              aria-label="Assessment type"
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
              className={FILTER_CLASS}
            >
              <option value="all">All Assessments</option>
              <option value="assignment">Assignments</option>
              <option value="homework">Homework</option>
              <option value="test">Tests</option>
              <option value="exam">Exams</option>
            </select>

            <select
              value={status}
              aria-label="Submission status"
              onChange={(event) => changeStatus(event.target.value)}
              className={FILTER_CLASS}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Grading</option>
              <option value="manual_review">Manual Review</option>
              <option value="graded">Graded</option>
              <option value="ready_to_publish">Ready to Publish</option>
              <option value="published">Published</option>
              <option value="unpublished">Unpublished</option>
            </select>
          </div>

          {hasFilters && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-500">{filtered.length} matching submissions</p>

              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                <X size={14} />
                Clear Filters
              </button>
            </div>
          )}
        </div>

        {/* LOADING */}

        {loading ? (
          <div className="flex min-h-56 flex-col items-center justify-center gap-3">
            <LoaderCircle size={30} className="animate-spin text-indigo-600" />

            <p className="text-sm text-slate-500">Loading submissions...</p>
          </div>
        ) : filtered.length === 0 ? (
          /* EMPTY STATE */

          <div className="flex min-h-64 flex-col items-center justify-center px-5 py-10 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Inbox size={32} />
            </div>

            <h3 className="mt-4 font-bold text-slate-800">
              {error ? "Unable to load submissions" : "No submissions found"}
            </h3>

            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {error
                ? "Refresh the page to try again."
                : hasFilters
                  ? "Try changing your search or filters."
                  : "Student submissions will appear here."}
            </p>

            {hasFilters && !error && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-lg bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700"
              >
                Clear Filters
              </button>
            )}

            {error && (
              <button
                type="button"
                onClick={refreshSubmissions}
                className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Try Again
              </button>
            )}
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}

            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-245 text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    {TABLE_HEADERS.map((header) => (
                      <th
                        key={header}
                        scope="col"
                        className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-500"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {visible.map((submission) => (
                    <SubmissionRow key={submission.id} {...getSubmissionProps(submission)} />
                  ))}
                </tbody>
              </table>
            </div>

            {/* MOBILE AND TABLET CARDS */}

            <div className="grid gap-3 bg-slate-50/50 p-3 sm:grid-cols-2 sm:p-4 xl:hidden">
              {visible.map((submission) => (
                <SubmissionCard key={submission.id} {...getSubmissionProps(submission)} />
              ))}
            </div>

            {/* PAGINATION */}

            <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 px-4 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-xs text-slate-500">
                  Showing{" "}
                  <span className="font-semibold text-slate-700">
                    {(currentPage - 1) * pageSize + 1}–
                    {Math.min(currentPage * pageSize, filtered.length)}
                  </span>{" "}
                  of {filtered.length}
                </p>

                <select
                  aria-label="Submissions per page"
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-600"
                >
                  <option value={12}>12 / page</option>
                  <option value={24}>24 / page</option>
                  <option value={48}>48 / page</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                  className="flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="min-w-14 text-center text-xs font-semibold tabular-nums text-slate-700">
                  {currentPage} / {totalPages}
                </span>

                <button
                  type="button"
                  aria-label="Next page"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage(currentPage + 1)}
                  className="flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </footer>
          </>
        )}
      </section>

      {/* PUBLISH RESULT MODAL */}

      {publishTarget && (
        <PublishResultModal
          key={publishTarget.id}
          submission={publishTarget}
          onClose={() => setPublishTarget(null)}
          onPublished={() => {
            setPublishTarget(null);
            setMessage("Result published successfully.");
            refreshSubmissions();
          }}
        />
      )}

      {/* SUBMISSION DETAILS MODAL */}

      {selected && (
        <SubmissionDetailsModal
          key={selected.id}
          submission={selected}
          onClose={() => setSelected(null)}
          onUpdated={() => {
            setMessage("Grading completed successfully.");
            refreshSubmissions();
          }}
        />
      )}
    </div>
  );
}
