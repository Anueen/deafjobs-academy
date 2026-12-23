import { useEffect, useRef, useState } from "react";

import { createPortal } from "react-dom";

import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  CloudUpload,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Info,
} from "lucide-react";

import { downloadSyllabusTemplate, readSyllabusExcel } from "../../utils/syllabusExcel";

import { previewTopicsImport, importTopics } from "../../services/levelService";

/* STATUS CONFIGURATION */

const STATUS = {
  ready: {
    label: "Ready",
    color: "bg-green-50 text-green-700",
  },

  duplicate: {
    label: "Duplicate",
    color: "bg-amber-50 text-amber-700",
  },

  conflict: {
    label: "Order Conflict",
    color: "bg-red-50 text-red-700",
  },

  invalid: {
    label: "Invalid",
    color: "bg-red-50 text-red-700",
  },
};

/* SUMMARY CARD */

function SummaryCard({ label, value, color }) {
  return (
    <div className={`rounded-lg border p-3 ${color}`}>
      <p className="text-xl font-bold">{value}</p>

      <p className="mt-1 text-[11px] font-medium">{label}</p>
    </div>
  );
}

/* MAIN MODAL */

export default function ImportTopicsModal({ open = true, levels = [], onClose, onSuccess }) {
  if (!open) return null;

  return <ImportTopicsModalContent levels={levels} onClose={onClose} onSuccess={onSuccess} />;
}

function ImportTopicsModalContent({ levels, onClose, onSuccess }) {
  const inputRef = useRef(null);
  const busyRef = useRef(false);

  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [fileErrors, setFileErrors] = useState([]);
  const [preview, setPreview] = useState(null);

  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [dragging, setDragging] = useState(false);

  const isBusy = Boolean(busy);

  const levelMap = new Map(
    levels.map((level) => [level.id, level.name || level.title || level.id]),
  );

  /* MODAL SCROLL LOCK */

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape" && !busyRef.current) {
        onClose?.();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;

      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  /* BUSY STATE */

  function startBusy(action) {
    if (busyRef.current) return false;

    busyRef.current = true;
    setBusy(action);
    setError("");

    return true;
  }

  function finishBusy() {
    busyRef.current = false;
    setBusy("");
  }

  function handleClose() {
    if (busyRef.current) return;

    onClose?.();
  }

  /* DOWNLOAD TEMPLATE */

  async function handleDownloadTemplate() {
    if (!startBusy("template")) return;

    try {
      await downloadSyllabusTemplate(levels);
    } catch (error) {
      setError(error.message || "Unable to download template.");
    } finally {
      finishBusy();
    }
  }

  /* RESET IMPORT */

  function resetImport() {
    if (busyRef.current) return;

    setFile(null);
    setRows([]);
    setFileErrors([]);
    setPreview(null);
    setError("");
    setSuccess(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  /* READ EXCEL AND PREVIEW */

  async function handleFile(selectedFile) {
    if (!selectedFile) return;

    if (!startBusy("preview")) return;

    setFile(selectedFile);
    setRows([]);
    setFileErrors([]);
    setPreview(null);
    setSuccess(null);

    try {
      const result = await readSyllabusExcel(selectedFile, levels);

      setRows(result.rows);
      setFileErrors(result.errors);

      if (result.errors.length > 0) {
        setError("Fix the Excel validation errors and upload the file again.");

        return;
      }

      if (!result.rows.length) {
        setError("No topics found in the Excel file.");

        return;
      }

      const serverPreview = await previewTopicsImport(result.rows);

      setPreview(serverPreview);
    } catch (error) {
      setError(error.response?.data?.message || error.message || "Unable to read Excel file.");
    } finally {
      finishBusy();

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  /* DRAG AND DROP */

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);

    if (busyRef.current) return;

    const selectedFile = event.dataTransfer.files?.[0];

    handleFile(selectedFile);
  }

  /* REFRESH SERVER PREVIEW */

  async function handleRefreshPreview() {
    if (!rows.length || fileErrors.length) {
      return;
    }

    if (!startBusy("preview")) return;

    setPreview(null);

    try {
      const result = await previewTopicsImport(rows);

      setPreview(result);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to refresh import preview.");
    } finally {
      finishBusy();
    }
  }

  /* CONFIRM IMPORT */

  const ready = preview?.ready ?? 0;

  const canImport =
    Boolean(preview) &&
    ready > 0 &&
    ready <= 400 &&
    preview.conflicts === 0 &&
    preview.invalid === 0 &&
    fileErrors.length === 0 &&
    !isBusy &&
    !success;

  async function handleImport() {
    if (!canImport) return;

    if (!startBusy("import")) return;

    let result;

    try {
      result = await importTopics(rows);

      if (!result.success) {
        throw new Error(result.message || "Import failed.");
      }

      setSuccess(result);
    } catch (error) {
      const response = error.response?.data;

      if (Array.isArray(response?.rows)) {
        setPreview(response);
      } else {
        // Require another preview after an
        // uncertain or conflicting response.
        setPreview(null);
      }

      setError(response?.message || error.message || "Unable to import topics.");

      return;
    } finally {
      finishBusy();
    }

    // Keep refresh errors separate from
    // successful database imports.

    try {
      await onSuccess?.(result);
    } catch {
      setError(
        "Topics were imported, but the page could not refresh. Refresh the Levels page manually.",
      );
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
        aria-labelledby="import-topics-title"
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER */}

        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileSpreadsheet size={23} />
            </div>

            <div>
              <h2 id="import-topics-title" className="text-lg font-bold text-slate-900">
                Import Topics
              </h2>

              <p className="text-xs text-slate-500">Upload your syllabus from Excel.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isBusy}
            aria-label="Close import modal"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
          >
            <X size={21} />
          </button>
        </header>

        {/* SCROLLABLE CONTENT */}

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* SUCCESS SCREEN */}

          {success ? (
            <div className="space-y-4">
              <div
                role="status"
                className="rounded-xl border border-green-200 bg-green-50 p-5 text-center"
              >
                <CheckCircle2 size={38} className="mx-auto text-green-600" />

                <h3 className="mt-3 text-lg font-bold text-green-900">Import Successful</h3>

                <p className="mt-1 text-sm text-green-700">Your syllabus has been updated.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <SummaryCard
                  label="Topics Imported"
                  value={success.created ?? 0}
                  color="border-green-100 bg-green-50 text-green-700"
                />

                <SummaryCard
                  label="Duplicates Skipped"
                  value={success.skipped ?? 0}
                  color="border-amber-100 bg-amber-50 text-amber-700"
                />
              </div>
            </div>
          ) : (
            <>
              {/* DOWNLOAD TEMPLATE */}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-600">
                    <FileSpreadsheet size={22} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Excel Template</h3>

                    <p className="mt-1 text-xs text-slate-500">Includes levels and instructions.</p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleDownloadTemplate}
                  className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 disabled:opacity-50"
                >
                  {busy === "template" ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Download size={16} />
                  )}
                  Download Template
                </button>
              </div>

              {/* FILE INPUT */}

              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="hidden"
                onChange={(event) => handleFile(event.target.files?.[0])}
              />

              {/* UPLOAD AREA */}

              {!file ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => inputRef.current?.click()}
                  onDragOver={(event) => {
                    event.preventDefault();

                    if (!isBusy) {
                      setDragging(true);
                    }
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors disabled:opacity-50 ${
                    dragging
                      ? "border-indigo-500 bg-indigo-100"
                      : "border-indigo-200 bg-indigo-50/40 hover:bg-indigo-50"
                  }`}
                >
                  <CloudUpload size={32} className="text-indigo-600" />

                  <p className="text-sm font-semibold text-slate-800">
                    Click to upload or drag and drop
                  </p>

                  <p className="text-xs text-slate-500">Excel (.xlsx) · Maximum 2 MB</p>
                </button>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-3">
                  <FileSpreadsheet size={26} className="shrink-0 text-green-600" />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{file.name}</p>

                    <p className="mt-1 text-xs text-slate-500">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={resetImport}
                    aria-label="Remove selected file"
                    className="rounded-lg p-2 text-slate-500 hover:bg-white disabled:opacity-50"
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              {/* PROCESSING */}

              {busy === "preview" && (
                <div
                  role="status"
                  className="flex items-center justify-center gap-2 rounded-xl bg-indigo-50 p-4 text-sm font-medium text-indigo-700"
                >
                  <LoaderCircle size={20} className="animate-spin" />
                  Validating syllabus...
                </div>
              )}

              {/* EXCEL VALIDATION ERRORS */}

              {fileErrors.length > 0 && (
                <div className="space-y-2">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-red-700">
                    <AlertCircle size={18} />
                    Excel Errors ({fileErrors.length})
                  </h3>

                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-red-200 bg-red-50 p-3">
                    {fileErrors.map((item) => (
                      <div
                        key={item.row}
                        className="rounded-lg bg-white p-2.5 text-xs text-red-700"
                      >
                        <p className="font-bold">
                          Row {item.row}
                          {item.title ? ` — ${item.title}` : ""}
                        </p>

                        {item.messages.map((message, index) => (
                          <p key={index} className="mt-1">
                            {message}
                          </p>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SERVER PREVIEW */}

              {preview && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">Import Preview</h3>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={handleRefreshPreview}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 disabled:opacity-50"
                    >
                      <RefreshCw size={14} />
                      Refresh
                    </button>
                  </div>

                  {/* SUMMARY */}

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <SummaryCard
                      label="Total Topics"
                      value={preview.total}
                      color="border-slate-200 bg-slate-50 text-slate-700"
                    />

                    <SummaryCard
                      label="Ready to Import"
                      value={preview.ready}
                      color="border-green-100 bg-green-50 text-green-700"
                    />

                    <SummaryCard
                      label="Duplicates"
                      value={preview.duplicates}
                      color="border-amber-100 bg-amber-50 text-amber-700"
                    />

                    <SummaryCard
                      label="Errors"
                      value={preview.conflicts + preview.invalid}
                      color="border-red-100 bg-red-50 text-red-700"
                    />
                  </div>

                  {/* PREVIEW TABLE */}

                  <div className="max-h-72 overflow-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-125 text-left text-xs">
                      <thead className="sticky top-0 z-10 bg-slate-100 text-slate-600">
                        <tr>
                          <th className="px-3 py-2.5">Level</th>

                          <th className="px-3 py-2.5">Order</th>

                          <th className="px-3 py-2.5">Topic Name</th>

                          <th className="px-3 py-2.5">Status</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {preview.rows.map((row) => {
                          const status = STATUS[row.status] || STATUS.invalid;

                          return (
                            <tr key={row.index} className="hover:bg-slate-50">
                              <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                                {levelMap.get(row.levelId) || row.levelId}
                              </td>

                              <td className="px-3 py-3 font-medium text-slate-600">
                                {String(row.order).padStart(2, "0")}
                              </td>

                              <td className="px-3 py-3">
                                <p className="font-semibold text-slate-800">{row.title}</p>

                                <p className="mt-1 text-[11px] text-slate-500">
                                  {row.active ? "Active" : "Inactive"}
                                </p>
                              </td>

                              <td className="px-3 py-3">
                                <span
                                  title={row.message}
                                  className={`inline-flex whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold ${status.color}`}
                                >
                                  {status.label}
                                </span>

                                {["conflict", "invalid"].includes(row.status) && (
                                  <p className="mt-1 text-[11px] text-red-600">{row.message}</p>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* DUPLICATE INFORMATION */}

                  {preview.duplicates > 0 && (
                    <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                      <Info size={17} className="shrink-0" />
                      Existing topics will be skipped. Their data will not be overwritten.
                    </div>
                  )}

                  {/* CONFLICT INFORMATION */}

                  {(preview.conflicts > 0 || preview.invalid > 0) && (
                    <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-700">
                      <AlertCircle size={17} className="shrink-0" />
                      Fix invalid topics and duplicate active orders in your Excel file before
                      importing.
                    </div>
                  )}

                  {/* IMPORT LIMIT */}

                  {ready > 400 && (
                    <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                      Maximum 400 new topics per import. Split your Excel file into smaller files.
                    </div>
                  )}

                  {ready === 0 && preview.conflicts === 0 && preview.invalid === 0 && (
                    <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                      All topics already exist. Nothing new to import.
                    </p>
                  )}
                </div>
              )}

              {/* RETRY PREVIEW */}

              {!preview && rows.length > 0 && fileErrors.length === 0 && !isBusy && (
                <button
                  type="button"
                  onClick={handleRefreshPreview}
                  className="flex items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-600"
                >
                  <RefreshCw size={15} />
                  Retry Preview
                </button>
              )}
            </>
          )}

          {/* GENERAL ERROR */}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700"
            >
              <AlertCircle size={18} className="shrink-0" />

              <p>{error}</p>
            </div>
          )}
        </div>

        {/* FOOTER */}

        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white p-4">
          {success ? (
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <CheckCircle2 size={18} />
              Done
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={isBusy}
                onClick={handleClose}
                className="min-h-10 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={!canImport}
                onClick={handleImport}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy === "import" ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload size={17} />

                    {ready > 0
                      ? `Import ${ready} ${ready === 1 ? "Topic" : "Topics"}`
                      : "Import Topics"}
                  </>
                )}
              </button>
            </>
          )}
        </footer>
      </section>
    </div>,
    document.body,
  );
}
