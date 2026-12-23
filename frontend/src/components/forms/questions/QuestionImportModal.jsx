import { useEffect, useMemo, useRef, useState } from "react";

import {
  X,
  Upload,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  CloudUpload,
  AlertCircle,
  LoaderCircle,
  Trash2,
  CheckCircle2,
  Database,
  Zap,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";

import { parseQuestionFile } from "../../../utils/questionImport";

import { downloadQuestionExcelTemplate } from "../../../utils/questionExcel";

import { downloadImportTemplate } from "../../../constants/questionImportTemplates";

import { QUESTION_TYPES, QUESTION_DIFFICULTIES } from "../../../constants/questionTypes";

/* SHARED STYLES */

const BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const SECONDARY_BUTTON = `${BUTTON} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;

const PRIMARY_BUTTON = `${BUTTON} bg-indigo-600 text-white hover:bg-indigo-700`;

const TYPE_MAP = new Map(QUESTION_TYPES.map((type) => [type.value, type]));

/* TEMPLATE BUTTON */

function TemplateButton({ icon: Icon, title, description, color, onClick, disabled }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left transition-colors hover:border-indigo-300 hover:bg-slate-50 disabled:opacity-50"
    >
      <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${color}`}>
        <Icon size={22} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-800">{title}</p>

        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      </div>

      <Download size={16} className="shrink-0 text-slate-400" />
    </button>
  );
}

/* STAT CARD */

function StatCard({ icon: Icon, title, value, color }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3">
      <div
        className={`hidden size-9 shrink-0 items-center justify-center rounded-lg sm:flex ${color}`}
      >
        <Icon size={18} />
      </div>

      <div>
        <p className="text-xl font-bold tabular-nums text-slate-900">{value}</p>

        <p className="text-xs text-slate-500">{title}</p>
      </div>
    </div>
  );
}

/* TYPE BADGE */

function TypeBadge({ type }) {
  return (
    <span className="inline-flex rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700">
      {TYPE_MAP.get(type)?.label || String(type || "Unknown")}
    </span>
  );
}

/* DIFFICULTY BADGE */

function DifficultyBadge({ difficulty }) {
  const config = QUESTION_DIFFICULTIES.find((item) => item.value === difficulty);

  return (
    <span
      className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${
        config?.color || "bg-slate-100 text-slate-600"
      }`}
    >
      {config?.label || String(difficulty || "Unknown")}
    </span>
  );
}

/* BASIC LOCAL VALIDATION */

function validateQuestions(questions, levels, topics) {
  const errors = [];

  const levelMap = new Map(levels.map((level) => [level.id, level]));

  const topicMap = new Map(topics.map((topic) => [topic.id, topic]));

  questions.forEach((question, index) => {
    const messages = [];

    if (!TYPE_MAP.has(question.type)) {
      messages.push("Invalid question type");
    }

    if (typeof question.instruction !== "string" || !question.instruction.trim()) {
      messages.push("Instruction is required");
    }

    const level = levelMap.get(question.levelId);

    const topic = topicMap.get(question.topicId);

    if (!level || level.active !== true) {
      messages.push("Invalid or inactive level");
    }

    if (!topic || topic.active !== true) {
      messages.push("Invalid or inactive topic");
    } else if (topic.levelId !== question.levelId) {
      messages.push("Topic does not belong to the selected level");
    }

    if (!QUESTION_DIFFICULTIES.some((item) => item.value === question.difficulty)) {
      messages.push("Invalid difficulty");
    }

    if (
      typeof question.marks !== "number" ||
      !Number.isFinite(question.marks) ||
      question.marks <= 0
    ) {
      messages.push("Marks must be positive");
    }

    if (typeof question.active !== "boolean") {
      messages.push("Active must be true or false");
    }

    if (["picture_identification", "picture_description"].includes(question.type)) {
      try {
        const url = new URL(question.imageUrl);

        if (url.protocol !== "https:") {
          throw new Error("Invalid protocol");
        }
      } catch {
        messages.push("A valid HTTPS image URL is required");
      }
    }

    if (messages.length) {
      errors.push({
        row: index + 1,
        message: messages.join("; "),
      });
    }
  });

  return errors;
}

/* FILE SIZE */

function formatFileSize(size) {
  if (size < 1024) {
    return `${size} B`;
  }

  return `${(size / 1024).toFixed(1)} KB`;
}

/* MAIN MODAL */

export default function QuestionImportModal({ levels = [], topics = [], onClose, onImport }) {
  const dialogRef = useRef(null);
  const fileInputRef = useRef(null);
  const busyRef = useRef(false);

  /* FILE STATES */

  const [file, setFile] = useState(null);

  const [questions, setQuestions] = useState([]);

  const [dragging, setDragging] = useState(false);

  /* VALIDATION STATES */

  const [error, setError] = useState("");

  const [localErrors, setLocalErrors] = useState([]);

  const [serverErrors, setServerErrors] = useState([]);

  /* LOADING STATES */

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [downloading, setDownloading] = useState(false);

  const [forceInactive, setForceInactive] = useState(true);

  const busy = loading || saving || downloading;

  /* OPEN NATIVE DIALOG */

  useEffect(() => {
    const dialog = dialogRef.current;

    const previousOverflow = document.body.style.overflow;

    const previousFocus = document.activeElement;

    document.body.style.overflow = "hidden";

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }

      document.body.style.overflow = previousOverflow;

      previousFocus?.focus?.();
    };
  }, []);

  /* LOOKUP MAPS */

  const levelMap = useMemo(() => new Map(levels.map((level) => [level.id, level])), [levels]);

  const topicMap = useMemo(() => new Map(topics.map((topic) => [topic.id, topic])), [topics]);

  /* EFFECTIVE IMPORT DATA */

  const importQuestions = useMemo(
    () =>
      questions.map((question) => ({
        ...question,

        active: forceInactive ? false : question.active,
      })),
    [questions, forceInactive],
  );

  /* PREVIEW STATISTICS */

  const statistics = useMemo(() => {
    let automatic = 0;
    let manual = 0;
    let totalMarks = 0;

    importQuestions.forEach((question) => {
      const gradingMode = TYPE_MAP.get(question.type)?.gradingMode;

      if (gradingMode === "automatic") {
        automatic++;
      }

      if (gradingMode === "manual") {
        manual++;
      }

      if (typeof question.marks === "number" && Number.isFinite(question.marks)) {
        totalMarks += question.marks;
      }
    });

    return {
      total: importQuestions.length,
      automatic,
      manual,
      totalMarks,
    };
  }, [importQuestions]);

  const canImport =
    !busy && questions.length > 0 && localErrors.length === 0 && serverErrors.length === 0;

  /* CLOSE MODAL */

  function handleClose() {
    if (busyRef.current) return;

    onClose();
  }

  /* CLEAR FILE */

  function clearFile() {
    if (busyRef.current) return;

    setFile(null);
    setQuestions([]);
    setError("");
    setLocalErrors([]);
    setServerErrors([]);
    setDragging(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  /* DOWNLOAD TEMPLATE */

  async function handleDownload(format) {
    if (busyRef.current) return;

    busyRef.current = true;
    setDownloading(true);
    setError("");

    try {
      if (format === "xlsx") {
        await downloadQuestionExcelTemplate({
          levels,
          topics,
        });
      } else {
        downloadImportTemplate(format);
      }
    } catch (err) {
      setError(err.message || "Unable to download template.");
    } finally {
      busyRef.current = false;
      setDownloading(false);
    }
  }

  /* READ SELECTED FILE */

  async function handleFile(selectedFile) {
    if (busyRef.current || !selectedFile) {
      return;
    }

    busyRef.current = true;

    setFile(selectedFile);
    setQuestions([]);
    setLocalErrors([]);
    setServerErrors([]);
    setError("");
    setDragging(false);
    setLoading(true);

    try {
      const parsed = await parseQuestionFile(selectedFile, {
        levels,
        topics,
      });

      const validationErrors = validateQuestions(parsed, levels, topics);

      setQuestions(parsed);
      setLocalErrors(validationErrors);

      if (validationErrors.length > 0) {
        setError(`${validationErrors.length} question(s) require correction.`);
      }
    } catch (err) {
      setError(err.message || "Unable to read the selected file.");
    } finally {
      busyRef.current = false;
      setLoading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  /* FILE INPUT */

  function handleFileChange(event) {
    const selectedFile = event.target.files?.[0];

    if (selectedFile) {
      handleFile(selectedFile);
    }
  }

  /* DRAG AND DROP */

  function handleDragOver(event) {
    event.preventDefault();

    if (busyRef.current) return;

    event.dataTransfer.dropEffect = "copy";

    setDragging(true);
  }

  function handleDragLeave(event) {
    event.preventDefault();

    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) {
      return;
    }

    setDragging(false);
  }

  function handleDrop(event) {
    event.preventDefault();

    setDragging(false);

    if (busyRef.current) return;

    const files = event.dataTransfer.files;

    if (files.length !== 1) {
      clearFile();

      setError("Please upload one file at a time.");

      return;
    }

    handleFile(files[0]);
  }

  /* SUBMIT IMPORT */

  async function handleImport() {
    if (busyRef.current || !canImport) {
      return;
    }

    busyRef.current = true;

    setSaving(true);
    setError("");
    setServerErrors([]);

    try {
      await onImport(importQuestions);

      onClose();
    } catch (err) {
      const response = err.response?.data;

      setError(response?.message || err.message || "Question import failed.");

      setServerErrors(Array.isArray(response?.errors) ? response.errors : []);
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  const validationErrors = [...localErrors, ...serverErrors];

  const invalidRows = new Set(validationErrors.map((item) => item.row));
  /* MAIN UI */

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="question-import-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-auto max-h-[94dvh] w-[calc(100%-1rem)] max-w-4xl overflow-hidden rounded-2xl border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 sm:w-[calc(100%-2rem)]"
    >
      <div className="flex max-h-[94dvh] min-h-0 flex-col">
        {/* HEADER */}

        <header className="flex shrink-0 items-center gap-3 border-b border-slate-200 px-4 py-4 sm:px-5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Upload size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 id="question-import-title" className="text-lg font-bold text-slate-900">
              Import Questions
            </h2>

            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Add up to 100 questions at once.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close import"
            disabled={busy}
            onClick={handleClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
          >
            <X size={21} />
          </button>
        </header>

        {/* SCROLLABLE BODY */}

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {/* DOWNLOAD TEMPLATES */}

          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-800">Download a template</h3>

            <div className="grid gap-2.5 sm:grid-cols-3">
              <TemplateButton
                icon={FileSpreadsheet}
                title="Excel Template"
                description=".xlsx · All 12 types"
                color="bg-emerald-50 text-emerald-600"
                disabled={busy}
                onClick={() => handleDownload("xlsx")}
              />

              <TemplateButton
                icon={FileJson}
                title="JSON Template"
                description=".json · All 12 types"
                color="bg-indigo-50 text-indigo-600"
                disabled={busy}
                onClick={() => handleDownload("json")}
              />

              <TemplateButton
                icon={FileText}
                title="CSV Template"
                description=".csv · 8 types"
                color="bg-slate-100 text-slate-600"
                disabled={busy}
                onClick={() => handleDownload("csv")}
              />
            </div>

            <p className="text-xs leading-5 text-slate-500">
              Excel includes examples, instructions and your current level and topic IDs. JSON and
              CSV templates contain sample questions that should be edited before importing.
            </p>
          </section>

          {/* LEVEL AND TOPIC REFERENCES */}

          <details className="group rounded-xl border border-slate-200">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-3 text-sm font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
              <Database size={17} className="text-indigo-500" />

              <span className="flex-1">View Level and Topic IDs</span>

              <ChevronDown
                size={17}
                className="text-slate-400 transition-transform group-open:rotate-180"
              />
            </summary>

            <div className="max-h-60 space-y-4 overflow-y-auto border-t border-slate-100 p-3">
              {levels
                .filter((level) => level.active === true)
                .map((level) => (
                  <div key={level.id}>
                    <p className="text-sm font-semibold text-slate-800">{level.name}</p>

                    <code className="break-all text-xs text-indigo-600">{level.id}</code>

                    <div className="mt-2 space-y-1.5">
                      {topics
                        .filter((topic) => topic.levelId === level.id && topic.active === true)
                        .map((topic) => (
                          <div
                            key={topic.id}
                            className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs"
                          >
                            <span className="text-slate-700">{topic.title}</span>

                            <code className="break-all text-indigo-600">{topic.id}</code>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}

              {!levels.some((level) => level.active === true) && (
                <p className="text-xs text-slate-500">No active levels available.</p>
              )}
            </div>
          </details>

          {/* FILE UPLOAD */}

          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-800">Upload question file</h3>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.json,.csv"
              disabled={busy}
              onChange={handleFileChange}
              className="hidden"
            />

            {!file ? (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors ${
                  dragging ? "border-indigo-500 bg-indigo-100" : "border-indigo-200 bg-indigo-50/30"
                }`}
              >
                <div className="flex size-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                  <CloudUpload size={27} />
                </div>

                <p className="mt-1 text-sm font-semibold text-slate-800">
                  Drag and drop your file here
                </p>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-md px-2 py-1 text-sm font-semibold text-indigo-600 hover:bg-indigo-100 disabled:opacity-50"
                >
                  or browse files
                </button>

                <p className="text-xs text-slate-500">XLSX, JSON, CSV · Maximum 1 MB</p>
              </div>
            ) : (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`flex items-center gap-3 rounded-xl border p-3 ${
                  dragging ? "border-indigo-400 bg-indigo-50" : "border-slate-200 bg-slate-50"
                }`}
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-600">
                  <FileSpreadsheet size={23} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="break-all text-sm font-semibold text-slate-800">{file.name}</p>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatFileSize(file.size)}
                    {" · "}
                    {loading
                      ? "Reading file..."
                      : questions.length
                        ? `${questions.length} questions loaded`
                        : "File selected"}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg px-2 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 disabled:opacity-40"
                >
                  Change
                </button>

                <button
                  type="button"
                  aria-label="Remove selected file"
                  disabled={busy}
                  onClick={clearFile}
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            )}
          </section>

          {/* LOADING INDICATOR */}

          {(loading || downloading || saving) && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 rounded-lg bg-indigo-50 p-3 text-sm font-medium text-indigo-700"
            >
              <LoaderCircle size={19} className="animate-spin" />

              {saving
                ? "Validating and importing questions..."
                : downloading
                  ? "Preparing template..."
                  : "Reading and checking file..."}
            </div>
          )}

          {/* ERROR PANEL */}

          {(error || validationErrors.length > 0) && (
            <section
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-700"
            >
              <div className="flex items-start gap-2">
                <AlertCircle size={19} className="mt-0.5 shrink-0" />

                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-wrap break-words text-sm font-semibold">
                    {error || "Question validation failed"}
                  </p>

                  <p className="mt-1 text-xs leading-5">
                    Correct any invalid data in your file before importing again.
                  </p>
                </div>
              </div>

              {validationErrors.length > 0 && (
                <div className="mt-3 max-h-48 space-y-1.5 overflow-y-auto">
                  {validationErrors.map((item, index) => (
                    <div
                      key={index}
                      className="rounded-lg border border-red-100 bg-white px-3 py-2 text-xs leading-5"
                    >
                      <span className="font-semibold">
                        {item.row != null ? `Question ${item.row}: ` : ""}
                      </span>

                      {typeof item.message === "string" ? item.message : "Invalid question data"}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* QUESTION PREVIEW */}

          {questions.length > 0 && (
            <section className="space-y-3">
              {/* STATISTICS */}

              <div className="grid grid-cols-3 gap-2.5">
                <StatCard
                  icon={Database}
                  title="Total"
                  value={statistics.total}
                  color="bg-indigo-50 text-indigo-600"
                />

                <StatCard
                  icon={Zap}
                  title="Automatic"
                  value={statistics.automatic}
                  color="bg-violet-50 text-violet-600"
                />

                <StatCard
                  icon={FileText}
                  title="Manual"
                  value={statistics.manual}
                  color="bg-amber-50 text-amber-600"
                />
              </div>

              {/* VALIDATION STATUS */}

              {localErrors.length === 0 && !error && serverErrors.length === 0 && (
                <div className="flex items-start gap-2.5 rounded-lg bg-emerald-50 p-3 text-emerald-700">
                  <CheckCircle2 size={19} className="mt-0.5 shrink-0" />

                  <div>
                    <p className="text-sm font-semibold">File ready for server validation</p>

                    <p className="mt-0.5 text-xs">
                      Basic checks passed. Full validation occurs during import.
                    </p>
                  </div>
                </div>
              )}

              {/* PREVIEW HEADER */}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-800">Question preview</h3>

                <span className="text-xs text-slate-500">
                  Total marks: <strong className="text-slate-700">{statistics.totalMarks}</strong>
                </span>
              </div>

              {/* DESKTOP PREVIEW TABLE */}

              <div className="hidden max-h-80 overflow-auto rounded-xl border border-slate-200 md:block">
                <table className="w-full min-w-160 text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-slate-50">
                    <tr className="border-b border-slate-200">
                      {["#", "Question", "Type", "Difficulty", "Marks", "Status"].map((heading) => (
                        <th
                          key={heading}
                          scope="col"
                          className="px-3 py-3 text-xs font-semibold text-slate-500"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {importQuestions.map((question, index) => (
                      <tr
                        key={index}
                        className={`border-b border-slate-100 last:border-0 ${
                          invalidRows.has(index + 1) ? "bg-red-50" : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="px-3 py-3 text-xs text-slate-500">{index + 1}</td>

                        <td className="max-w-70 px-3 py-3">
                          <p className="break-words text-sm font-semibold text-slate-800">
                            {String(question.instruction || "Untitled question")}
                          </p>

                          {question.question && (
                            <p className="mt-1 line-clamp-2 break-words text-xs text-slate-500">
                              {String(question.question)}
                            </p>
                          )}

                          <p className="mt-1 text-xs text-slate-400">
                            {levelMap.get(question.levelId)?.name || "Unknown level"}
                            {" · "}
                            {topicMap.get(question.topicId)?.title || "Unknown topic"}
                          </p>
                        </td>

                        <td className="px-3 py-3">
                          <TypeBadge type={question.type} />
                        </td>

                        <td className="px-3 py-3">
                          <DifficultyBadge difficulty={question.difficulty} />
                        </td>

                        <td className="px-3 py-3 font-semibold tabular-nums text-slate-700">
                          {String(question.marks ?? "—")}
                        </td>

                        <td className="px-3 py-3">
                          <span
                            className={`text-xs font-medium ${
                              question.active === true ? "text-emerald-600" : "text-slate-500"
                            }`}
                          >
                            {question.active === true ? "Active" : "Inactive"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBILE PREVIEW CARDS */}

              <div className="max-h-80 space-y-2 overflow-y-auto md:hidden">
                {importQuestions.map((question, index) => (
                  <article
                    key={index}
                    className={`space-y-2 rounded-xl border p-3 ${
                      invalidRows.has(index + 1)
                        ? "border-red-200 bg-red-50"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <TypeBadge type={question.type} />

                      <span className="text-xs text-slate-500">#{index + 1}</span>
                    </div>

                    <p className="break-words text-sm font-semibold text-slate-800">
                      {String(question.instruction || "Untitled question")}
                    </p>

                    {question.question && (
                      <p className="break-words text-xs text-slate-500">
                        {String(question.question)}
                      </p>
                    )}

                    <p className="text-xs text-slate-400">
                      {levelMap.get(question.levelId)?.name || "Unknown level"}
                      {" · "}
                      {topicMap.get(question.topicId)?.title || "Unknown topic"}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <DifficultyBadge difficulty={question.difficulty} />

                      <span className="text-xs font-medium text-slate-600">
                        {String(question.marks ?? "—")} marks
                      </span>

                      <span className="text-xs text-slate-500">
                        {question.active === true ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              {/* IMPORT SETTINGS */}

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input
                  type="checkbox"
                  checked={forceInactive}
                  disabled={busy}
                  onChange={(event) => setForceInactive(event.target.checked)}
                  className="mt-1 size-4 shrink-0 accent-indigo-600"
                />

                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Import all questions as inactive
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Review imported questions before enabling them for assessments. Uncheck to
                    preserve the status specified in your file.
                  </p>
                </div>
              </label>
            </section>
          )}

          {/* SECURITY NOTE */}

          <div className="flex items-start gap-2.5 rounded-lg bg-slate-50 p-3">
            <ShieldCheck size={19} className="mt-0.5 shrink-0 text-slate-500" />

            <p className="text-xs leading-5 text-slate-500">
              Questions and answer keys are validated by the server. Answer keys remain in protected
              storage and must not be shared with students.
            </p>
          </div>
        </div>

        {/* FOOTER */}

        <footer className="flex shrink-0 flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-slate-500">
            {questions.length > 0
              ? `${questions.length} questions selected`
              : "Maximum 100 questions per import"}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleClose}
              className={`${SECONDARY_BUTTON} flex-1 sm:flex-none`}
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={!canImport}
              onClick={handleImport}
              className={`${PRIMARY_BUTTON} flex-1 sm:flex-none`}
            >
              {saving ? <LoaderCircle size={18} className="animate-spin" /> : <Upload size={17} />}

              {saving
                ? "Importing..."
                : questions.length > 0
                  ? `Import ${questions.length} Questions`
                  : "Import Questions"}
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
