import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Database,
  Download,
  CheckCircle2,
  Archive,
  Upload,
  Zap,
  FileText,
  Plus,
  Search,
  LoaderCircle,
  RefreshCw,
  AlertCircle,
  X,
} from "lucide-react";

import QuestionModal from "../../components/forms/questions/QuestionModal";

import QuestionCard, { QuestionRow } from "../../components/assessment/QuestionCard";

import QuestionPreviewModal from "../../components/assessment/QuestionPreviewModal";

import QuestionImportModal from "../../components/forms/questions/QuestionImportModal";

import QuestionExportModal from "../../components/forms/questions/QuestionExportModal";
import Pagination from "../../components/common/Pagination";

import {
  getQuestions,
  createQuestion,
  getQuestionById,
  importQuestions,
  updateQuestion,
  updateQuestionStatus,
} from "../../services/questionService";

import { getLevels, getTopics } from "../../services/levelService";

import { mapQuestionToForm } from "../../utils/questionFormMapper";

import { QUESTION_TYPES, QUESTION_DIFFICULTIES } from "../../constants/questionTypes";

/* STYLES */

const BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const SECONDARY_BUTTON = `${BUTTON} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`;

const PRIMARY_BUTTON = `${BUTTON} bg-indigo-600 text-white hover:bg-indigo-700`;

const INPUT =
  "min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

/* DEFAULT FILTERS */

const DEFAULT_FILTERS = {
  search: "",
  level: "all",
  topic: "all",
  type: "all",
  difficulty: "all",
  grading: "all",
  status: "all",
};

/* STAT CARD */

function StatCard({ title, value, icon: Icon, color, selected, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex min-w-0 items-center gap-3 rounded-xl border bg-white p-3 text-left transition-colors sm:p-4 ${
        selected
          ? "border-indigo-400 ring-1 ring-indigo-400"
          : "border-slate-200 hover:border-indigo-200"
      }`}
    >
      <div className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${color}`}>
        <Icon size={21} />
      </div>

      <div className="min-w-0">
        <p className="text-xl font-bold text-slate-900 sm:text-2xl">{value}</p>

        <p className="mt-0.5 text-xs text-slate-500">{title}</p>
      </div>
    </button>
  );
}

/* FILTER SELECT */

function FilterSelect({ label, value, options, onChange }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label className="block text-xs font-medium text-slate-500">{label}</label>

      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={INPUT}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/* MAIN PAGE */

export default function QuestionBank() {
  /* DATABASE DATA */

  const [questions, setQuestions] = useState([]);

  const [levels, setLevels] = useState([]);

  const [topics, setTopics] = useState([]);

  /* PAGE STATES */

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [message, setMessage] = useState(null);

  const [processingId, setProcessingId] = useState(null);

  const processingRef = useRef(false);
  const requestRef = useRef(0);

  /* FILTER STATES */

  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  /* PAGINATION */

  const [currentPage, setCurrentPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);

  /* MODAL STATES */

  const [modalOpen, setModalOpen] = useState(false);

  const [modalMode, setModalMode] = useState("create");

  const [initialQuestionData, setInitialQuestionData] = useState(null);

  const [editingQuestionId, setEditingQuestionId] = useState(null);

  const [previewQuestion, setPreviewQuestion] = useState(null);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  /* LOAD DATABASE DATA */

  const fetchData = useCallback(async () => {
    const requestId = ++requestRef.current;

    setLoading(true);
    setError("");

    try {
      const [questionData, levelData, topicData] = await Promise.all([
        getQuestions(),
        getLevels(),
        getTopics(),
      ]);

      if (requestId !== requestRef.current) {
        return;
      }

      setQuestions(questionData);
      setLevels(levelData);
      setTopics(topicData);
    } catch (err) {
      if (requestId !== requestRef.current) {
        return;
      }

      console.error("Question bank loading failed:", err);

      setError(err.message || "Unable to load question bank.");
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchData();

    return () => {
      requestRef.current += 1;
    };
  }, [fetchData]);

  /* LOOKUP MAPS */

  const levelMap = useMemo(() => new Map(levels.map((level) => [level.id, level])), [levels]);

  const topicMap = useMemo(() => new Map(topics.map((topic) => [topic.id, topic])), [topics]);

  /* STATISTICS */

  const statistics = useMemo(() => {
    return {
      total: questions.length,

      active: questions.filter((question) => question.active === true).length,

      inactive: questions.filter((question) => question.active !== true).length,

      automatic: questions.filter((question) => question.gradingMode === "automatic").length,

      manual: questions.filter((question) => question.gradingMode === "manual").length,
    };
  }, [questions]);

  /* FILTER MANAGEMENT */

  function changeFilter(key, value) {
    setFilters((previous) => ({
      ...previous,
      [key]: value,

      ...(key === "level" ? { topic: "all" } : {}),
    }));

    setCurrentPage(1);
  }

  function resetFilters() {
    setFilters({ ...DEFAULT_FILTERS });
    setCurrentPage(1);
  }

  function applyQuickFilter(key, value) {
    setFilters({
      ...DEFAULT_FILTERS,
      [key]: value,
    });

    setCurrentPage(1);
  }

  const hasFilters = Object.keys(DEFAULT_FILTERS).some(
    (key) => filters[key] !== DEFAULT_FILTERS[key],
  );

  /* STAT CARDS */

  const statCards = [
    {
      title: "Total Questions",
      value: statistics.total,
      icon: Database,
      color: "bg-indigo-50 text-indigo-600",
      selected: !hasFilters,
      onClick: resetFilters,
    },
    {
      title: "Active Questions",
      value: statistics.active,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
      selected: filters.status === "active",
      onClick: () => applyQuickFilter("status", "active"),
    },
    {
      title: "Inactive Questions",
      value: statistics.inactive,
      icon: Archive,
      color: "bg-slate-100 text-slate-600",
      selected: filters.status === "inactive",
      onClick: () => applyQuickFilter("status", "inactive"),
    },
    {
      title: "Automatic Grading",
      value: statistics.automatic,
      icon: Zap,
      color: "bg-violet-50 text-violet-600",
      selected: filters.grading === "automatic",
      onClick: () => applyQuickFilter("grading", "automatic"),
    },
    {
      title: "Manual Grading",
      value: statistics.manual,
      icon: FileText,
      color: "bg-amber-50 text-amber-600",
      selected: filters.grading === "manual",
      onClick: () => applyQuickFilter("grading", "manual"),
    },
  ];

  /* AVAILABLE TOPICS */

  const availableTopics = useMemo(
    () => topics.filter((topic) => filters.level === "all" || topic.levelId === filters.level),
    [topics, filters.level],
  );

  /* FILTER QUESTIONS */

  const filteredQuestions = useMemo(() => {
    const term = filters.search.trim().toLowerCase();

    return questions.filter((question) => {
      const level = levelMap.get(question.levelId);

      const topic = topicMap.get(question.topicId);

      const type = QUESTION_TYPES.find((item) => item.value === question.type);

      const matchesSearch = [
        question.instruction,
        question.question,
        question.type,
        type?.label,
        level?.name,
        level?.title,
        topic?.title,
      ].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(term),
      );

      const matchesLevel = filters.level === "all" || question.levelId === filters.level;

      const matchesTopic = filters.topic === "all" || question.topicId === filters.topic;

      const matchesType = filters.type === "all" || question.type === filters.type;

      const matchesDifficulty =
        filters.difficulty === "all" || question.difficulty === filters.difficulty;

      const matchesGrading = filters.grading === "all" || question.gradingMode === filters.grading;

      const matchesStatus =
        filters.status === "all" ||
        (filters.status === "active" && question.active === true) ||
        (filters.status === "inactive" && question.active !== true);

      return (
        matchesSearch &&
        matchesLevel &&
        matchesTopic &&
        matchesType &&
        matchesDifficulty &&
        matchesGrading &&
        matchesStatus
      );
    });
  }, [questions, filters, levelMap, topicMap]);

  /* PAGINATION */

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / pageSize));

  const safePage = Math.min(currentPage, totalPages);

  const startIndex = (safePage - 1) * pageSize;

  const paginatedQuestions = filteredQuestions.slice(startIndex, startIndex + pageSize);

  /* REFRESH QUESTION LIST */

  async function refreshQuestions(successMessage) {
    try {
      const updatedQuestions = await getQuestions();

      setQuestions(updatedQuestions);

      setMessage({
        type: "success",
        text: successMessage,
      });
    } catch {
      setMessage({
        type: "warning",
        text: `${successMessage} Please refresh the list to see the latest data.`,
      });
    }
  }

  /* CLOSE QUESTION MODAL */

  function closeQuestionModal() {
    setModalOpen(false);
    setInitialQuestionData(null);
    setEditingQuestionId(null);
  }

  /* CREATE QUESTION */

  function handleCreateQuestion() {
    setMessage(null);
    setModalMode("create");
    setInitialQuestionData(null);
    setEditingQuestionId(null);
    setModalOpen(true);
  }

  /* PREVIEW QUESTION */

  function handlePreviewQuestion(question) {
    setPreviewQuestion(question);
  }

  /* EDIT / DUPLICATE QUESTION */

  async function loadQuestionForForm(question, mode) {
    if (processingRef.current) return;

    processingRef.current = true;

    setProcessingId(question.id);
    setMessage(null);

    try {
      const details = await getQuestionById(question.id);

      const mappedData = mapQuestionToForm(details);

      if (mode === "duplicate") {
        // New duplicate questions start inactive.
        mappedData.form.active = false;
      }

      setModalMode(mode === "edit" ? "edit" : "create");

      setInitialQuestionData(mappedData);

      setEditingQuestionId(mode === "edit" ? question.id : null);

      setModalOpen(true);
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.message || err.message || "Unable to load question details.",
      });
    } finally {
      processingRef.current = false;
      setProcessingId(null);
    }
  }

  function handleEditQuestion(question) {
    return loadQuestionForForm(question, "edit");
  }

  function handleDuplicateQuestion(question) {
    return loadQuestionForForm(question, "duplicate");
  }

  /* SAVE QUESTION */

  async function handleSaveQuestion(data) {
    const editing = modalMode === "edit" && Boolean(editingQuestionId);

    const result = editing
      ? await updateQuestion(editingQuestionId, data)
      : await createQuestion(data);

    await refreshQuestions(
      result.message ||
        (editing ? "Question updated successfully." : "Question created successfully."),
    );

    resetFilters();

    return result;
  }

  /* ENABLE / DISABLE QUESTION */

  async function handleToggleQuestion(question) {
    if (processingRef.current) return;

    const nextActive = !question.active;

    const action = nextActive ? "Enable" : "Disable";

    if (!window.confirm(`${action} this question?`)) {
      return;
    }

    processingRef.current = true;

    setProcessingId(question.id);
    setMessage(null);

    try {
      const result = await updateQuestionStatus(question.id, nextActive);

      setQuestions((previous) =>
        previous.map((item) =>
          item.id === question.id
            ? {
                ...item,
                active: nextActive,
              }
            : item,
        ),
      );

      await refreshQuestions(
        result.message || `Question ${nextActive ? "enabled" : "disabled"} successfully.`,
      );
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Unable to update question status.",
      });
    } finally {
      processingRef.current = false;
      setProcessingId(null);
    }
  }

  /* IMPORT QUESTIONS */

  async function handleImportQuestions(items) {
    const result = await importQuestions(items);

    await refreshQuestions(result.message || "Questions imported successfully.");

    resetFilters();

    return result;
  }

  /* SHARED QUESTION PROPS */

  function getQuestionProps(question) {
    return {
      question,

      levelName: levelMap.get(question.levelId)?.name || "Unknown Level",

      topicName: topicMap.get(question.topicId)?.title || "Unknown Topic",

      processing: Boolean(processingId),

      onPreview: handlePreviewQuestion,
      onEdit: handleEditQuestion,
      onDuplicate: handleDuplicateQuestion,
      onToggleStatus: handleToggleQuestion,
    };
  }

  const actionsDisabled = loading || Boolean(error) || Boolean(processingId);

  /* MAIN UI */

  return (
    <section className="min-w-0 space-y-5">
      {/* PAGE HEADER */}
      <header className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Question Bank</h1>

          <p className="mt-1 text-sm text-slate-500">
            Create and manage questions for assignments, homework, tests and exams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* REFRESH */}

          <button
            type="button"
            title="Refresh questions"
            aria-label="Refresh questions"
            disabled={loading || Boolean(processingId)}
            onClick={() => {
              setMessage(null);
              fetchData();
            }}
            className={`${SECONDARY_BUTTON} size-10 px-0`}
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>

          {/* IMPORT */}

          <button
            type="button"
            disabled={actionsDisabled || !levels.length || !topics.length}
            onClick={() => setImportModalOpen(true)}
            className={SECONDARY_BUTTON}
          >
            <Upload size={17} />
            Import
          </button>
          <button
            type="button"
            disabled={loading || questions.length === 0}
            onClick={() => setExportModalOpen(true)}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={17} />
            Export
          </button>
          {/* ADD QUESTION */}

          <button
            type="button"
            disabled={actionsDisabled || !levels.length || !topics.length}
            onClick={handleCreateQuestion}
            className={PRIMARY_BUTTON}
          >
            <Plus size={19} />
            Add Question
          </button>
        </div>
      </header>
      {/* ACTION MESSAGE */}
      {message && (
        <div
          role={message.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${
            message.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : message.type === "warning"
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 size={20} className="shrink-0" />
          ) : (
            <AlertCircle size={20} className="shrink-0" />
          )}

          <p className="flex-1 leading-5">{message.text}</p>

          <button type="button" aria-label="Dismiss message" onClick={() => setMessage(null)}>
            <X size={17} />
          </button>
        </div>
      )}
      {/* LOADING */}
      {loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white py-16 text-sm font-medium text-indigo-600"
        >
          <LoaderCircle size={24} className="animate-spin" />
          Loading question bank...
        </div>
      ) : error ? (
        /* ERROR STATE */

        <div className="flex flex-col items-center rounded-xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle size={32} className="text-red-600" />

          <h2 className="mt-3 font-bold text-red-900">Unable to load questions</h2>

          <p className="mt-1 text-sm text-red-700">{error}</p>

          <button type="button" onClick={fetchData} className={`${SECONDARY_BUTTON} mt-4`}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      ) : (
        <>
          {/* STATISTICS */}

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-5">
            {statCards.map((stat) => (
              <StatCard key={stat.title} {...stat} />
            ))}
          </div>

          {/* QUESTION MANAGEMENT */}

          <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {/* TOOLBAR */}

            <div className="space-y-4 border-b border-slate-200 p-3 sm:p-4">
              {/* SEARCH */}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={18}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="search"
                    aria-label="Search questions"
                    placeholder="Search questions, topics or instructions..."
                    value={filters.search}
                    onChange={(event) => changeFilter("search", event.target.value)}
                    className={`${INPUT} pl-10`}
                  />
                </div>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                  >
                    <X size={15} />
                    Clear Filters
                  </button>
                )}
              </div>

              {/* SIX FILTERS */}

              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
                <FilterSelect
                  label="Level"
                  value={filters.level}
                  onChange={(value) => changeFilter("level", value)}
                  options={[
                    {
                      value: "all",
                      label: "All Levels",
                    },
                    ...levels.map((level) => ({
                      value: level.id,
                      label: level.name || level.id,
                    })),
                  ]}
                />

                <FilterSelect
                  label="Topic"
                  value={filters.topic}
                  onChange={(value) => changeFilter("topic", value)}
                  options={[
                    {
                      value: "all",
                      label: "All Topics",
                    },
                    ...availableTopics.map((topic) => ({
                      value: topic.id,
                      label: topic.title,
                    })),
                  ]}
                />

                <FilterSelect
                  label="Question Type"
                  value={filters.type}
                  onChange={(value) => changeFilter("type", value)}
                  options={[
                    {
                      value: "all",
                      label: "All Types",
                    },
                    ...QUESTION_TYPES,
                  ]}
                />

                <FilterSelect
                  label="Difficulty"
                  value={filters.difficulty}
                  onChange={(value) => changeFilter("difficulty", value)}
                  options={[
                    {
                      value: "all",
                      label: "All Difficulties",
                    },
                    ...QUESTION_DIFFICULTIES,
                  ]}
                />

                <FilterSelect
                  label="Grading"
                  value={filters.grading}
                  onChange={(value) => changeFilter("grading", value)}
                  options={[
                    {
                      value: "all",
                      label: "All Grading",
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

                <FilterSelect
                  label="Status"
                  value={filters.status}
                  onChange={(value) => changeFilter("status", value)}
                  options={[
                    {
                      value: "all",
                      label: "All Status",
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
            </div>

            {/* RESULT COUNT */}

            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
              <p className="text-xs text-slate-500">
                <span className="font-semibold text-slate-700">{filteredQuestions.length}</span> of{" "}
                {questions.length} questions
              </p>

              {processingId && (
                <span className="flex items-center gap-2 text-xs text-indigo-600">
                  <LoaderCircle size={15} className="animate-spin" />
                  Processing...
                </span>
              )}
            </div>

            {/* EMPTY STATE */}

            {filteredQuestions.length === 0 ? (
              <div className="flex flex-col items-center px-4 py-14 text-center">
                <div className="flex size-14 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                  <Database size={27} />
                </div>

                <h3 className="mt-4 font-bold text-slate-800">
                  {questions.length === 0 ? "No questions yet" : "No matching questions"}
                </h3>

                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  {questions.length === 0
                    ? "Create a question manually or import questions from a file."
                    : "Try changing your search or filters."}
                </p>

                <button
                  type="button"
                  disabled={questions.length === 0 && (!levels.length || !topics.length)}
                  onClick={questions.length === 0 ? handleCreateQuestion : resetFilters}
                  className={`${PRIMARY_BUTTON} mt-4`}
                >
                  {questions.length === 0 ? (
                    <>
                      <Plus size={17} />
                      Add Question
                    </>
                  ) : (
                    "Clear Filters"
                  )}
                </button>
              </div>
            ) : (
              <>
                {/* DESKTOP TABLE */}

                <div className="hidden overflow-x-auto xl:block">
                  <table className="w-full min-w-225 text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50">
                      <tr>
                        <th scope="col" className="px-4 py-3 text-xs font-semibold text-slate-500">
                          Question
                        </th>

                        <th scope="col" className="px-3 py-3 text-xs font-semibold text-slate-500">
                          Type
                        </th>

                        <th scope="col" className="px-3 py-3 text-xs font-semibold text-slate-500">
                          Difficulty
                        </th>

                        <th
                          scope="col"
                          className="px-3 py-3 text-center text-xs font-semibold text-slate-500"
                        >
                          Marks
                        </th>

                        <th scope="col" className="px-3 py-3 text-xs font-semibold text-slate-500">
                          Grading
                        </th>

                        <th scope="col" className="px-3 py-3 text-xs font-semibold text-slate-500">
                          Status
                        </th>

                        <th
                          scope="col"
                          className="px-4 py-3 text-right text-xs font-semibold text-slate-500"
                        >
                          Actions
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {paginatedQuestions.map((question) => (
                        <QuestionRow key={question.id} {...getQuestionProps(question)} />
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE / TABLET CARDS */}

                <div className="grid gap-3 bg-slate-50/50 p-3 md:grid-cols-2 xl:hidden">
                  {paginatedQuestions.map((question) => (
                    <QuestionCard key={question.id} {...getQuestionProps(question)} />
                  ))}
                </div>

                {/* PAGINATION */}

                <div className="border-t border-slate-200 p-3 sm:p-4">
                  <Pagination
                    currentPage={safePage}
                    totalPages={totalPages}
                    totalItems={filteredQuestions.length}
                    pageSize={pageSize}
                    onPageChange={setCurrentPage}
                    onPageSizeChange={(size) => {
                      setPageSize(Number(size));
                      setCurrentPage(1);
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </>
      )}
      {/* CREATE / EDIT / DUPLICATE MODAL */}
      {modalOpen && (
        <QuestionModal
          levels={levels}
          topics={topics}
          mode={modalMode}
          initialData={initialQuestionData}
          onClose={closeQuestionModal}
          onSave={handleSaveQuestion}
        />
      )}
      {/* QUESTION PREVIEW MODAL */}
      {previewQuestion && (
        <QuestionPreviewModal
          key={previewQuestion.id}
          questionId={previewQuestion.id}
          onClose={() => setPreviewQuestion(null)}
        />
      )}
      {/* QUESTION IMPORT MODAL */}
      {importModalOpen && (
        <QuestionImportModal
          levels={levels}
          topics={topics}
          onClose={() => setImportModalOpen(false)}
          onImport={handleImportQuestions}
        />
      )}
      {exportModalOpen && (
        <QuestionExportModal
          questions={questions}
          levels={levels}
          topics={topics}
          onClose={() => setExportModalOpen(false)}
        />
      )}{" "}
    </section>
  );
}
