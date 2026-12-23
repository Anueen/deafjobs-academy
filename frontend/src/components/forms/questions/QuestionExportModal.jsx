import { useEffect, useMemo, useRef, useState } from "react";

import {
  X,
  Download,
  FileSpreadsheet,
  FileJson,
  Database,
  Zap,
  FileText,
  ShieldAlert,
  AlertCircle,
  LoaderCircle,
  CheckCircle2,
  Circle,
  RotateCcw,
} from "lucide-react";

import { QUESTION_TYPES, QUESTION_DIFFICULTIES } from "../../../constants/questionTypes";

import { exportQuestions } from "../../../services/questionService";

import { exportQuestionsToExcel, exportQuestionsToJSON } from "../../../utils/questionExcel";

/* SHARED STYLES */

const SELECT_CLASS =
  "w-full min-h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100 disabled:opacity-60";

const BUTTON_CLASS =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const DEFAULT_FILTERS = {
  level: "all",
  topic: "all",
  type: "all",
  difficulty: "all",
  grading: "all",
  status: "all",
};

/* FORMAT OPTION */

function FormatOption({ icon: Icon, title, description, selected, color, disabled, onClick }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={`flex min-w-0 items-start gap-3 rounded-xl border p-3 text-left transition-colors disabled:opacity-50 sm:p-4 ${
        selected
          ? "border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500"
          : "border-slate-200 bg-white hover:border-indigo-300"
      }`}
    >
      <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${color}`}>
        <Icon size={23} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-800">{title}</p>

        <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
      </div>

      {selected ? (
        <CheckCircle2 size={18} className="shrink-0 text-indigo-600" />
      ) : (
        <Circle size={18} className="shrink-0 text-slate-300" />
      )}
    </button>
  );
}

/* FILTER FIELD */

function FilterField({ label, value, options, disabled, onChange }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="text-xs font-semibold text-slate-600">{label}</span>

      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={SELECT_CLASS}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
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

      <div className="min-w-0">
        <p className="text-xl font-bold tabular-nums text-slate-900">{value}</p>

        <p className="text-xs text-slate-500">{title}</p>
      </div>
    </div>
  );
}

/* MAIN MODAL */

export default function QuestionExportModal({ questions = [], levels = [], topics = [], onClose }) {
  const dialogRef = useRef(null);
  const busyRef = useRef(false);
  const controllerRef = useRef(null);

  /* EXPORT SETTINGS */

  const [format, setFormat] = useState("xlsx");

  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  /* EXPORT STATES */

  const [exporting, setExporting] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [stage, setStage] = useState("");

  const [progress, setProgress] = useState({
    completed: 0,
    total: 0,
    percentage: 0,
  });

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
      controllerRef.current?.abort();

      if (dialog?.open) {
        dialog.close();
      }

      document.body.style.overflow = previousOverflow;

      previousFocus?.focus?.();
    };
  }, []);

  /* AVAILABLE TOPICS */

  const availableTopics = useMemo(
    () => topics.filter((topic) => filters.level === "all" || topic.levelId === filters.level),
    [topics, filters.level],
  );

  /* FILTER QUESTIONS */

  const selectedQuestions = useMemo(
    () =>
      questions.filter((question) => {
        const matchesLevel = filters.level === "all" || question.levelId === filters.level;

        const matchesTopic = filters.topic === "all" || question.topicId === filters.topic;

        const matchesType = filters.type === "all" || question.type === filters.type;

        const matchesDifficulty =
          filters.difficulty === "all" || question.difficulty === filters.difficulty;

        const matchesGrading =
          filters.grading === "all" || question.gradingMode === filters.grading;

        const matchesStatus =
          filters.status === "all" ||
          (filters.status === "active" && question.active === true) ||
          (filters.status === "inactive" && question.active !== true);

        return (
          matchesLevel &&
          matchesTopic &&
          matchesType &&
          matchesDifficulty &&
          matchesGrading &&
          matchesStatus
        );
      }),
    [questions, filters],
  );

  /* EXPORT STATISTICS */

  const statistics = useMemo(() => {
    const automatic = selectedQuestions.filter(
      (question) => question.gradingMode === "automatic",
    ).length;

    const manual = selectedQuestions.filter((question) => question.gradingMode === "manual").length;

    const totalMarks = selectedQuestions.reduce(
      (total, question) => total + (Number(question.marks) || 0),
      0,
    );

    return {
      total: selectedQuestions.length,
      automatic,
      manual,
      totalMarks,
    };
  }, [selectedQuestions]);

  const hasFilters = Object.values(filters).some((value) => value !== "all");

  const canExport = !exporting && selectedQuestions.length > 0;

  /* UPDATE FILTER */

  function updateFilter(key, value) {
    if (busyRef.current) return;

    setError("");
    setSuccess("");

    setFilters((previous) => ({
      ...previous,
      [key]: value,

      ...(key === "level" ? { topic: "all" } : {}),
    }));
  }

  /* RESET FILTERS */

  function resetFilters() {
    if (busyRef.current) return;

    setFilters(DEFAULT_FILTERS);
    setError("");
    setSuccess("");
  }

  /* CHANGE FORMAT */

  function changeFormat(value) {
    if (busyRef.current) return;

    setFormat(value);
    setError("");
    setSuccess("");
  }

  /* CLOSE MODAL */

  function handleClose() {
    if (busyRef.current) return;

    onClose();
  }

  /* CANCEL EXPORT REQUEST */

  function handleCancelExport() {
    controllerRef.current?.abort();
  }

  /* EXPORT QUESTIONS */

  async function handleExport() {
    if (busyRef.current || !canExport) {
      return;
    }

    const questionIds = [...new Set(selectedQuestions.map((question) => question.id))];

    if (questionIds.some((id) => typeof id !== "string" || !id)) {
      setError("Invalid question selection.");
      return;
    }

    const controller = new AbortController();

    controllerRef.current = controller;
    busyRef.current = true;

    setExporting(true);
    setError("");
    setSuccess("");
    setStage("Fetching questions");

    setProgress({
      completed: 0,
      total: questionIds.length,
      percentage: 0,
    });

    try {
      /* FETCH PRIVATE ANSWERS */

      const result = await exportQuestions(questionIds, {
        signal: controller.signal,

        onProgress: (data) => {
          if (!controller.signal.aborted) {
            setProgress(data);
          }
        },
      });

      if (controller.signal.aborted) {
        return;
      }

      /* GENERATE DOWNLOAD FILE */

      setStage("Generating file");

      if (format === "xlsx") {
        await exportQuestionsToExcel({
          questions: result.questions,
          levels,
          topics,
        });
      } else {
        exportQuestionsToJSON({
          questions: result.questions,
        });
      }

      setSuccess(`Download requested for ${result.total} questions.`);

      setProgress({
        completed: result.total,
        total: result.total,
        percentage: 100,
      });
    } catch (err) {
      if (controller.signal.aborted) {
        setError("Export cancelled.");
      } else {
        setError(err.response?.data?.message || err.message || "Unable to export questions.");
      }
    } finally {
      controllerRef.current = null;
      busyRef.current = false;

      setExporting(false);
      setStage("");
    }
  }

  /* MAIN UI */

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="question-export-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-auto max-h-[94dvh] w-[calc(100%-1rem)] max-w-2xl overflow-hidden rounded-2xl border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 sm:w-[calc(100%-2rem)]"
    >
      <div className="flex max-h-[94dvh] min-h-0 flex-col">
        {/* HEADER */}

        <header className="flex shrink-0 items-center gap-3 border-b border-slate-200 px-4 py-4 sm:px-5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Download size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 id="question-export-title" className="text-lg font-bold text-slate-900">
              Export Questions
            </h2>

            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Download questions and answer keys.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close export"
            disabled={exporting}
            onClick={handleClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
          >
            <X size={21} />
          </button>
        </header>

        {/* SCROLLABLE BODY */}

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {/* EXPORT FORMAT */}

          <section className="space-y-2.5">
            <h3 id="export-format-label" className="text-sm font-semibold text-slate-800">
              Export format
            </h3>

            <div
              role="radiogroup"
              aria-labelledby="export-format-label"
              className="grid gap-2.5 sm:grid-cols-2"
            >
              <FormatOption
                icon={FileSpreadsheet}
                title="Excel Workbook"
                description=".xlsx · Editable spreadsheet"
                selected={format === "xlsx"}
                disabled={exporting}
                color="bg-emerald-50 text-emerald-600"
                onClick={() => changeFormat("xlsx")}
              />

              <FormatOption
                icon={FileJson}
                title="JSON File"
                description=".json · Structured data"
                selected={format === "json"}
                disabled={exporting}
                color="bg-indigo-50 text-indigo-600"
                onClick={() => changeFormat("json")}
              />
            </div>
          </section>

          {/* EXPORT FILTERS */}

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-800">Filter questions</h3>

              <button
                type="button"
                disabled={exporting || !hasFilters}
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 disabled:opacity-40"
              >
                <RotateCcw size={14} />
                Reset filters
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* LEVEL */}

              <FilterField
                label="Level"
                value={filters.level}
                disabled={exporting}
                onChange={(value) => updateFilter("level", value)}
                options={[
                  {
                    value: "all",
                    label: "All Levels",
                  },
                  ...levels.map((level) => ({
                    value: level.id,

                    label: `${level.name || level.title || level.id}${
                      level.active === false ? " (Inactive)" : ""
                    }`,
                  })),
                ]}
              />

              {/* TOPIC */}

              <FilterField
                label="Topic"
                value={filters.topic}
                disabled={exporting}
                onChange={(value) => updateFilter("topic", value)}
                options={[
                  {
                    value: "all",
                    label: "All Topics",
                  },
                  ...availableTopics.map((topic) => ({
                    value: topic.id,

                    label: `${topic.title || topic.id}${
                      topic.active === false ? " (Inactive)" : ""
                    }`,
                  })),
                ]}
              />

              {/* QUESTION TYPE */}

              <FilterField
                label="Question Type"
                value={filters.type}
                disabled={exporting}
                onChange={(value) => updateFilter("type", value)}
                options={[
                  {
                    value: "all",
                    label: "All Question Types",
                  },
                  ...QUESTION_TYPES.map((type) => ({
                    value: type.value,
                    label: type.label,
                  })),
                ]}
              />

              {/* DIFFICULTY */}

              <FilterField
                label="Difficulty"
                value={filters.difficulty}
                disabled={exporting}
                onChange={(value) => updateFilter("difficulty", value)}
                options={[
                  {
                    value: "all",
                    label: "All Difficulties",
                  },
                  ...QUESTION_DIFFICULTIES.map((difficulty) => ({
                    value: difficulty.value,
                    label: difficulty.label,
                  })),
                ]}
              />

              {/* GRADING MODE */}

              <FilterField
                label="Grading Mode"
                value={filters.grading}
                disabled={exporting}
                onChange={(value) => updateFilter("grading", value)}
                options={[
                  {
                    value: "all",
                    label: "All Grading Modes",
                  },
                  {
                    value: "automatic",
                    label: "Automatic",
                  },
                  {
                    value: "manual",
                    label: "Manual",
                  },
                ]}
              />

              {/* STATUS */}

              <FilterField
                label="Status"
                value={filters.status}
                disabled={exporting}
                onChange={(value) => updateFilter("status", value)}
                options={[
                  {
                    value: "all",
                    label: "All Statuses",
                  },
                  {
                    value: "active",
                    label: "Active",
                  },
                  {
                    value: "inactive",
                    label: "Inactive",
                  },
                ]}
              />
            </div>
          </section>

          {/* STATISTICS */}

          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-800">Export summary</h3>

              <span className="text-xs text-slate-500">
                {statistics.total} of {questions.length} questions
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <StatCard
                icon={Database}
                title="Selected"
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

            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="text-xs text-slate-500">Total marks</span>

              <span className="text-sm font-semibold tabular-nums text-slate-800">
                {statistics.totalMarks}
              </span>
            </div>
          </section>

          {/* EMPTY STATE */}

          {selectedQuestions.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center">
              <Database size={28} className="mx-auto text-slate-300" />

              <p className="mt-2 text-sm font-semibold text-slate-700">No matching questions</p>

              <p className="mt-1 text-xs text-slate-500">
                Change your filters to select questions for export.
              </p>
            </div>
          )}

          {/* IMPORT LIMIT NOTICE */}

          {statistics.total > 100 && (
            <div className="flex items-start gap-2.5 rounded-lg border border-blue-100 bg-blue-50 p-3 text-blue-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />

              <p className="text-xs leading-5">
                This export contains more than 100 questions. Split the file into smaller batches
                before importing it again.
              </p>
            </div>
          )}

          {/* EXPORT PROGRESS */}

          {exporting && (
            <section
              role="status"
              className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50 p-3"
            >
              <div className="flex items-center gap-2">
                <LoaderCircle size={18} className="animate-spin text-indigo-600" />

                <p className="flex-1 text-sm font-semibold text-indigo-700">{stage}...</p>

                <span className="text-sm font-semibold tabular-nums text-indigo-700">
                  {progress.percentage}%
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Question retrieval progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress.percentage}
                className="h-2 overflow-hidden rounded-full bg-indigo-100"
              >
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{
                    width: `${progress.percentage}%`,
                  }}
                />
              </div>

              <p className="text-xs text-indigo-600">
                {progress.completed} of {progress.total} questions retrieved
              </p>

              {stage === "Fetching questions" && (
                <button
                  type="button"
                  onClick={handleCancelExport}
                  className="text-xs font-semibold text-indigo-700 hover:underline"
                >
                  Cancel export
                </button>
              )}
            </section>
          )}

          {/* ERROR MESSAGE */}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-red-700"
            >
              <AlertCircle size={19} className="mt-0.5 shrink-0" />

              <p className="break-words text-sm">{error}</p>
            </div>
          )}

          {/* SUCCESS MESSAGE */}

          {success && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-700"
            >
              <CheckCircle2 size={19} className="mt-0.5 shrink-0" />

              <div>
                <p className="text-sm font-semibold">{success}</p>

                <p className="mt-1 text-xs">Check your browser downloads.</p>
              </div>
            </div>
          )}

          {/* SECURITY NOTICE */}

          <div className="flex items-start gap-2.5 rounded-lg border border-amber-100 bg-amber-50 p-3">
            <ShieldAlert size={19} className="mt-0.5 shrink-0 text-amber-600" />

            <div>
              <p className="text-xs font-semibold text-amber-800">Confidential answer keys</p>

              <p className="mt-1 text-xs leading-5 text-amber-700">
                Exported files contain private answers and model answers. Keep these files
                accessible only to authorized teachers.
              </p>
            </div>
          </div>
        </div>

        {/* FOOTER */}

        <footer className="flex shrink-0 flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-slate-500">
            {statistics.total} questions · {format === "xlsx" ? "Excel" : "JSON"}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={handleClose}
              className={`${BUTTON_CLASS} flex-1 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 sm:flex-none`}
            >
              {success ? "Close" : "Cancel"}
            </button>

            <button
              type="button"
              disabled={!canExport}
              onClick={handleExport}
              className={`${BUTTON_CLASS} flex-1 bg-indigo-600 text-white hover:bg-indigo-700 sm:flex-none`}
            >
              {exporting ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Download size={17} />
              )}

              {exporting ? "Exporting..." : `Export ${statistics.total} Questions`}
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
