import { useEffect, useMemo, useState } from "react";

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
} from "lucide-react";

import { getSubmissions, gradeSubmission } from "../../services/submissionService";
import PublishResultModal from "../../components/assessment/PublishResultModal";
import SubmissionCard from "../../components/assessment/SubmissionCard";

import SubmissionDetailsModal from "../../components/assessment/SubmissionDetailsModal";

const PAGE_SIZE = 12;

export default function Submissions() {
  const [submissions, setSubmissions] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [publishTarget, setPublishTarget] = useState(null);
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");

  const [type, setType] = useState("all");

  const [status, setStatus] = useState("all");

  const [page, setPage] = useState(1);

  const [refresh, setRefresh] = useState(0);

  const [processing, setProcessing] = useState(null);

  const [selected, setSelected] = useState(null);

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

        if (active) {
          setSubmissions(data);
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setError(error.response?.data?.message || "Unable to load submissions.");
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

  const stats = useMemo(() => {
    return [
      {
        label: "Total Submissions",
        value: submissions.length,
        icon: Files,
        color: "bg-indigo-100 text-indigo-600",
      },

      {
        label: "Pending Grading",
        value: submissions.filter((item) => item.gradingStatus === "pending").length,

        icon: Clock,
        color: "bg-amber-100 text-amber-600",
      },

      {
        label: "Manual Review",
        value: submissions.filter((item) => item.gradingStatus === "manual_review").length,

        icon: ClipboardPen,
        color: "bg-blue-100 text-blue-600",
      },

      {
        label: "Graded",
        value: submissions.filter((item) => item.gradingStatus === "graded").length,

        icon: CheckCircle2,
        color: "bg-green-100 text-green-600",
      },
    ];
  }, [submissions]);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return submissions.filter((item) => {
      const matchesSearch =
        !keyword ||
        String(item.studentName).toLowerCase().includes(keyword) ||
        String(item.assessmentTitle).toLowerCase().includes(keyword);

      const matchesType = type === "all" || item.assessmentType === type;

      const matchesStatus = status === "all" || item.gradingStatus === status;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [submissions, search, type, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  const currentPage = Math.min(page, totalPages);

  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  async function handleGrade(submission) {
    if (processing) return;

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

      setRefresh((value) => value + 1);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to grade submission.");
    } finally {
      setProcessing(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Submissions</h1>

          <p className="mt-1 text-sm text-slate-500">Review and grade student assessments.</p>

          <p className="mt-1 text-xs text-slate-400">Showing the latest 200 submissions.</p>
        </div>

        <button
          type="button"
          disabled={loading || Boolean(processing)}
          onClick={() => setRefresh((value) => value + 1)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50"
        >
          <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className={`flex size-11 items-center justify-center rounded-xl ${stat.color}`}>
                <Icon size={23} />
              </div>

              <p className="mt-3 text-2xl font-bold text-slate-900">{stat.value}</p>

              <p className="mt-1 text-sm text-slate-500">{stat.label}</p>
            </div>
          );
        })}
      </div>

      {/* FILTERS */}

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-3">
        <div className="relative">
          <Search size={19} className="absolute left-3 top-3 text-slate-400" />

          <input
            type="search"
            value={search}
            aria-label="Search submissions"
            placeholder="Search student or assessment..."
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <select
          value={type}
          aria-label="Assessment type"
          onChange={(event) => {
            setType(event.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
        >
          <option value="all">All Assessments</option>

          <option value="assignment">Assignments</option>

          <option value="homework">Homework</option>

          <option value="test">Tests</option>

          <option value="exam">Examinations</option>
        </select>

        <select
          value={status}
          aria-label="Grading status"
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
        >
          <option value="all">All Statuses</option>

          <option value="pending">Pending</option>

          <option value="manual_review">Manual Review</option>

          <option value="graded">Graded</option>
        </select>
      </div>

      {/* FEEDBACK */}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {message && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-700"
        >
          <CheckCircle2 size={20} />
          {message}
        </div>
      )}

      {/* SUBMISSIONS */}

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl bg-white py-16 text-slate-500">
          <LoaderCircle size={28} className="animate-spin text-indigo-600" />
          Loading submissions...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Inbox size={48} className="mx-auto text-slate-300" />

          <h3 className="mt-4 font-bold text-slate-800">No submissions found</h3>

          <p className="mt-2 text-sm text-slate-500">Student submissions will appear here.</p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {visible.map((submission) => (
              <SubmissionCard
                key={submission.id}
                submission={submission}
                onView={setSelected}
                onGrade={handleGrade}
                onPublish={setPublishTarget}
                processing={processing === submission.id}
              />
            ))}
          </div>

          {/* PAGINATION */}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–{" "}
              {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Previous page"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
                className="rounded-lg border border-slate-200 bg-white p-2 disabled:opacity-40"
              >
                <ChevronLeft size={20} />
              </button>

              <span className="text-sm font-semibold">
                {currentPage}/{totalPages}
              </span>

              <button
                type="button"
                aria-label="Next page"
                disabled={currentPage === totalPages}
                onClick={() => setPage(currentPage + 1)}
                className="rounded-lg border border-slate-200 bg-white p-2 disabled:opacity-40"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </>
      )}
      {publishTarget && (
        <PublishResultModal
          key={publishTarget.id}
          submission={publishTarget}
          onClose={() => setPublishTarget(null)}
          onPublished={() => {
            setMessage("Result published successfully.");

            setRefresh((value) => value + 1);
          }}
        />
      )}
      {selected && (
        <SubmissionDetailsModal
          key={selected.id}
          submission={selected}
          onClose={() => setSelected(null)}
          onUpdated={() => {
            setMessage("Grading completed successfully.");
            setRefresh((value) => value + 1);
          }}
        />
      )}
    </div>
  );
}
export async function saveManualGrades(id, payload) {
  const response = await api.post(`/admin/submissions/${id}/manual-grade`, payload, {
    timeout: 60000,
  });

  return response.data;
}
