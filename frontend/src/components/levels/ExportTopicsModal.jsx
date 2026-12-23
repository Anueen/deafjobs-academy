import { useEffect, useRef, useState } from "react";

import { createPortal } from "react-dom";

import {
  X,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  LoaderCircle,
  AlertCircle,
  Info,
  Layers,
} from "lucide-react";

import { exportSyllabus } from "../../utils/syllabusExcel";

/* SUMMARY CARD */

function SummaryCard({ label, value, color }) {
  return (
    <div className={`rounded-lg border p-3 ${color}`}>
      <p className="text-xl font-bold">{value}</p>

      <p className="mt-1 text-xs font-medium">{label}</p>
    </div>
  );
}

/* MODAL WRAPPER */

export default function ExportTopicsModal({ open = true, levels = [], topics = [], onClose }) {
  if (!open) return null;

  return <ExportTopicsModalContent levels={levels} topics={topics} onClose={onClose} />;
}

/* MAIN MODAL */

function ExportTopicsModalContent({ levels, topics, onClose }) {
  const busyRef = useRef(false);
  const closeButtonRef = useRef(null);

  const [levelId, setLevelId] = useState("all");

  const [includeInactive, setIncludeInactive] = useState(true);

  const [exporting, setExporting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  /* MODAL SCROLL LOCK */

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    const previousFocus = document.activeElement;

    document.body.style.overflow = "hidden";

    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape" && !busyRef.current) {
        onClose?.();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;

      window.removeEventListener("keydown", handleKeyDown);

      previousFocus?.focus?.();
    };
  }, [onClose]);

  /* FILTER TOPICS */

  const selectedTopics = topics.filter((topic) => levelId === "all" || topic.levelId === levelId);

  const filteredTopics = selectedTopics.filter((topic) => includeInactive || topic.active === true);

  const activeCount = filteredTopics.filter((topic) => topic.active === true).length;

  const inactiveCount = filteredTopics.length - activeCount;

  const totalCount = filteredTopics.length;

  const selectedLevel = levels.find((level) => level.id === levelId);

  const validLevel = levelId === "all" || Boolean(selectedLevel);

  const canExport = totalCount > 0 && validLevel && !exporting;

  /* CLOSE MODAL */

  function handleClose() {
    if (busyRef.current) return;

    onClose?.();
  }

  /* UPDATE FILTERS */

  function handleLevelChange(value) {
    setLevelId(value);
    setError("");
    setSuccess(false);
  }

  function handleStatusChange(value) {
    setIncludeInactive(value);
    setError("");
    setSuccess(false);
  }

  /* EXPORT EXCEL */

  async function handleExport() {
    if (!canExport || busyRef.current) {
      return;
    }

    busyRef.current = true;

    setExporting(true);
    setError("");
    setSuccess(false);

    try {
      await exportSyllabus({
        levels,
        topics,
        levelId,
        includeInactive,
      });

      setSuccess(true);
    } catch (error) {
      setError(error.message || "Unable to export syllabus.");
    } finally {
      busyRef.current = false;
      setExporting(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5"
      onClick={handleClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-topics-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* HEADER */}

        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-600">
              <FileSpreadsheet size={24} />
            </div>

            <div>
              <h2 id="export-topics-title" className="text-lg font-bold text-slate-900">
                Export Topics
              </h2>

              <p className="mt-0.5 text-xs text-slate-500">Download your syllabus as Excel.</p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            disabled={exporting}
            onClick={handleClose}
            aria-label="Close export modal"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
          >
            <X size={21} />
          </button>
        </header>

        {/* CONTENT */}

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* SELECT LEVEL */}

          <div className="space-y-2">
            <label
              htmlFor="export-level"
              className="flex items-center gap-2 text-sm font-semibold text-slate-700"
            >
              <Layers size={16} className="text-indigo-600" />
              Select Level
            </label>

            <select
              id="export-level"
              value={levelId}
              disabled={exporting}
              onChange={(event) => handleLevelChange(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:opacity-50"
            >
              <option value="all">All Levels</option>

              {levels.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.name || level.id}

                  {level.title ? ` — ${level.title}` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* FILE FORMAT */}

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-700">File Format</p>

            <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50/50 p-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-green-100 text-green-600">
                <FileSpreadsheet size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-slate-800">Microsoft Excel (.xlsx)</h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Editable and compatible with syllabus import.
                </p>
              </div>

              <CheckCircle2 size={20} className="shrink-0 text-green-600" />
            </div>
          </div>

          {/* EXPORT OPTIONS */}

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3">
            <input
              type="checkbox"
              checked={includeInactive}
              disabled={exporting}
              onChange={(event) => handleStatusChange(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-indigo-600"
            />

            <div>
              <p className="text-sm font-semibold text-slate-800">Include inactive topics</p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Include disabled topics in the exported workbook.
              </p>
            </div>
          </label>

          {/* EXPORT SUMMARY */}

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-800">Export Summary</h3>

            <div className="grid grid-cols-3 gap-2">
              <SummaryCard
                label="Total Topics"
                value={totalCount}
                color="border-indigo-100 bg-indigo-50 text-indigo-700"
              />

              <SummaryCard
                label="Active"
                value={activeCount}
                color="border-green-100 bg-green-50 text-green-700"
              />

              <SummaryCard
                label="Inactive"
                value={inactiveCount}
                color="border-slate-200 bg-slate-50 text-slate-600"
              />
            </div>
          </div>

          {/* WORKBOOK INFORMATION */}

          <div className="flex items-start gap-2.5 rounded-lg bg-indigo-50 p-3 text-xs leading-5 text-indigo-700">
            <Info size={18} className="shrink-0" />

            <div>
              <p className="font-semibold">Import-compatible workbook</p>

              <p className="mt-1">
                The exported file contains your selected topics and available levels. You can edit
                it and import new topics later.
              </p>
            </div>
          </div>

          {/* EMPTY STATE */}

          {totalCount === 0 && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
              <AlertCircle size={18} className="shrink-0" />
              No topics match your export selection.
            </div>
          )}

          {/* ERROR */}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700"
            >
              <AlertCircle size={18} className="shrink-0" />

              {error}
            </div>
          )}

          {/* SUCCESS */}

          {success && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-green-200 bg-green-50 p-3 text-green-700"
            >
              <CheckCircle2 size={21} className="shrink-0" />

              <div>
                <p className="text-sm font-bold">Excel File Generated</p>

                <p className="mt-1 text-xs leading-5">
                  Your workbook containing {totalCount} {totalCount === 1 ? "topic" : "topics"} is
                  ready. Check your browser's downloads.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER */}

        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white p-4">
          <button
            type="button"
            disabled={exporting}
            onClick={handleClose}
            className="min-h-10 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            {success ? "Done" : "Cancel"}
          </button>

          <button
            type="button"
            disabled={!canExport}
            onClick={handleExport}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download size={18} />

                {success
                  ? "Export Again"
                  : `Export ${totalCount} ${totalCount === 1 ? "Topic" : "Topics"}`}
              </>
            )}
          </button>
        </footer>
      </section>
    </div>,
    document.body,
  );
}
