import { useEffect, useState } from "react";

import {
  Database,
  CheckCircle2,
  Archive,
  Upload,
  Zap,
  Plus,
  Search,
  Filter,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import QuestionModal from "../../components/forms/questions/QuestionModal";
import QuestionCard from "../../components/assessment/QuestionCard";

import {
  getQuestions,
  createQuestion,
  getQuestionById,
  importQuestions,
  updateQuestion,
  updateQuestionStatus,
} from "../../services/questionService";
import Pagination from "../../components/common/Pagination";
import { mapQuestionToForm } from "../../utils/questionFormMapper";
import { getLevels, getTopics } from "../../services/levelService";
import QuestionPreviewModal from "../../components/assessment/QuestionPreviewModal";
import { QUESTION_TYPES, QUESTION_DIFFICULTIES } from "../../constants/questionTypes";
import QuestionImportModal from "../../components/forms/questions/QuestionImportModal";
const QuestionBank = () => {
  // DATABASE DATA
  const [questions, setQuestions] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [levels, setLevels] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [topics, setTopics] = useState([]);
  const [modalMode, setModalMode] = useState("create");
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [initialQuestionData, setInitialQuestionData] = useState(null);

  const [editingQuestionId, setEditingQuestionId] = useState(null);

  const [processingId, setProcessingId] = useState(null);
  // PAGE STATES
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [previewQuestion, setPreviewQuestion] = useState(null);

  // FILTER STATES
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const handleImportQuestions = async (questions) => {
    const result = await importQuestions(questions);

    setMessage(result.message);

    try {
      const updatedQuestions = await getQuestions();

      setQuestions(updatedQuestions);
    } catch {
      setMessage("Questions imported successfully. Please refresh the list.");
    }

    return result;
  };
  // FETCH DATABASE DATA
  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [questionData, levelData, topicData] = await Promise.all([
        getQuestions(),
        getLevels(),
        getTopics(),
      ]);

      setQuestions(questionData);
      setLevels(levelData);
      setTopics(topicData);
    } catch (err) {
      console.error("Unable to load question bank", err);

      setError(err.message || "Unable to load question bank.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // FILTER TOPICS BY SELECTED LEVEL
  const availableTopics = topics.filter(
    (topic) => levelFilter === "all" || topic.levelId === levelFilter,
  );

  // FILTER QUESTIONS
  const filteredQuestions = questions.filter((question) => {
    const searchTerm = search.trim().toLowerCase();

    const matchesSearch = [question.instruction, question.question, question.type].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(searchTerm),
    );

    const matchesLevel = levelFilter === "all" || question.levelId === levelFilter;

    const matchesTopic = topicFilter === "all" || question.topicId === topicFilter;

    const matchesType = typeFilter === "all" || question.type === typeFilter;

    const matchesDifficulty =
      difficultyFilter === "all" || question.difficulty === difficultyFilter;

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && question.active) ||
      (statusFilter === "inactive" && !question.active);

    return (
      matchesSearch &&
      matchesLevel &&
      matchesTopic &&
      matchesType &&
      matchesDifficulty &&
      matchesStatus
    );
  });

  // PAGINATION
  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / pageSize));

  const safePage = Math.min(currentPage, totalPages);

  const startIndex = (safePage - 1) * pageSize;

  const paginatedQuestions = filteredQuestions.slice(startIndex, startIndex + pageSize);

  // DASHBOARD STATISTICS
  const stats = [
    {
      title: "Total Questions",
      value: questions.length,
      icon: Database,
      color: "bg-indigo-100 text-indigo-600",
    },
    {
      title: "Active Questions",
      value: questions.filter((q) => q.active).length,
      icon: CheckCircle2,
      color: "bg-green-100 text-green-600",
    },
    {
      title: "Inactive Questions",
      value: questions.filter((q) => !q.active).length,
      icon: Archive,
      color: "bg-amber-100 text-amber-600",
    },
    {
      title: "Automatic Marking",
      value: questions.filter((q) => q.gradingMode === "automatic").length,
      icon: Zap,
      color: "bg-purple-100 text-purple-600",
    },
  ];

  // RESET FILTERS
  const resetFilters = () => {
    setSearch("");
    setLevelFilter("all");
    setTopicFilter("all");
    setTypeFilter("all");
    setDifficultyFilter("all");
    setStatusFilter("all");
    setCurrentPage(1);
  };

  // TEMPORARY CREATE HANDLER
  const handleCreateQuestion = () => {
    setMessage("");
    setModalMode("create");
    setInitialQuestionData(null);
    setEditingQuestionId(null);
    setModalOpen(true);
  };
  const handleSaveQuestion = async (payload) => {
    const result =
      modalMode === "edit"
        ? await updateQuestion(editingQuestionId, payload)
        : await createQuestion(payload);

    setMessage(result.message || "Question saved successfully.");

    try {
      const updatedQuestions = await getQuestions();

      setQuestions(updatedQuestions);
    } catch {
      setMessage("Question saved successfully. Please refresh the question list.");
    }

    return result;
  };
  // TEMPORARY PREVIEW HANDLER
  const handlePreviewQuestion = (question) => {
    setPreviewQuestion(question);
  };
  // TEMPORARY EDIT HANDLER
  const handleEditQuestion = async (question) => {
    if (processingId) return;

    setProcessingId(question.id);
    setMessage("");

    try {
      const details = await getQuestionById(question.id);

      const mappedData = mapQuestionToForm(details);

      setInitialQuestionData(mappedData);
      setEditingQuestionId(question.id);
      setModalMode("edit");
      setModalOpen(true);
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || "Unable to load question.");
    } finally {
      setProcessingId(null);
    }
  };
  const handleDuplicateQuestion = async (question) => {
    if (processingId) return;

    setProcessingId(question.id);
    setMessage("");

    try {
      const details = await getQuestionById(question.id);

      const mappedData = mapQuestionToForm(details);

      // DUPLICATE STARTS AS INACTIVE
      mappedData.form.active = false;

      setInitialQuestionData(mappedData);
      setEditingQuestionId(null);
      setModalMode("duplicate");
      setModalOpen(true);
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || "Unable to duplicate question.");
    } finally {
      setProcessingId(null);
    }
  };
  const handleToggleQuestion = async (question) => {
    if (processingId) return;

    const active = !question.active;

    const confirmed = window.confirm(
      `Are you sure you want to ${active ? "enable" : "disable"} this question?`,
    );

    if (!confirmed) return;

    setProcessingId(question.id);
    setMessage("");

    try {
      const result = await updateQuestionStatus(question.id, active);

      setQuestions((previous) =>
        previous.map((item) => (item.id === question.id ? { ...item, active } : item)),
      );

      setMessage(result.message);
    } catch (error) {
      setMessage(
        error.response?.data?.message || error.message || "Unable to update question status.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  const filterClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-indigo-500";

  // LOADING STATE
  if (loading) {
    return (
      <div role="status" className="flex items-center justify-center gap-3 py-20 text-indigo-600">
        <LoaderCircle className="animate-spin" />
        Loading question bank...
      </div>
    );
  }

  // ERROR STATE
  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>

        <button
          type="button"
          onClick={fetchData}
          className="mt-4 flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Question Bank</h1>

          <p className="mt-2 text-sm text-slate-500">
            Create and manage questions for assignments, tests and examinations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchData}
            aria-label="Refresh questions"
            className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw size={18} />
          </button>
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-3 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
          >
            <Upload size={18} />
            Bulk Import
          </button>
          <button
            type="button"
            onClick={handleCreateQuestion}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={18} />
            Create Question
          </button>
        </div>
      </header>

      {/* ACTION MESSAGE */}
      {message && (
        <p
          role="status"
          className="break-words rounded-xl bg-indigo-50 p-4 text-sm text-indigo-700"
        >
          {message}
        </p>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map(({ title, value, icon: Icon, color }) => (
          <div key={title} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className={`inline-flex rounded-xl p-3 ${color}`}>
              <Icon size={22} />
            </div>

            <p className="mt-4 text-sm text-slate-500">{title}</p>

            <h2 className="mt-1 text-3xl font-bold text-slate-900">{value}</h2>
          </div>
        ))}
      </div>

      {/* SEARCH AND FILTERS */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Filter size={16} />
            Search & Filters
          </h2>

          <button
            type="button"
            onClick={resetFilters}
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            Reset Filters
          </button>
        </div>

        {/* SEARCH INPUT */}
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

          <input
            type="search"
            aria-label="Search questions"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search questions..."
            className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        {/* FILTER SELECTS */}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {/* LEVEL */}
          <select
            aria-label="Filter by level"
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value);
              setTopicFilter("all");
              setCurrentPage(1);
            }}
            className={filterClass}
          >
            <option value="all">All Levels</option>

            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.name}
              </option>
            ))}
          </select>

          {/* TOPIC */}
          <select
            aria-label="Filter by topic"
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={filterClass}
          >
            <option value="all">All Topics</option>

            {availableTopics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.title}
              </option>
            ))}
          </select>

          {/* QUESTION TYPE */}
          <select
            aria-label="Filter by question type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={filterClass}
          >
            <option value="all">All Types</option>

            {QUESTION_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>

          {/* DIFFICULTY */}
          <select
            aria-label="Filter by difficulty"
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={filterClass}
          >
            <option value="all">All Difficulties</option>

            {QUESTION_DIFFICULTIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          {/* STATUS */}
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={filterClass}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </section>

      {/* RESULT COUNT */}
      <p className="text-sm text-slate-500">
        Showing {filteredQuestions.length} of {questions.length} questions
      </p>
      {!loading && filteredQuestions.length > 0 && (
        <Pagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filteredQuestions.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      )}
      {/* QUESTION CARDS */}
      {filteredQuestions.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <div className="rounded-full bg-slate-100 p-5 text-slate-400">
            <Database size={36} />
          </div>

          <h3 className="mt-4 font-semibold text-slate-900">
            {questions.length === 0 ? "No questions yet" : "No matching questions"}
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            {questions.length === 0
              ? "Create your first question to get started."
              : "Try changing your search or filters."}
          </p>

          <button
            type="button"
            onClick={questions.length === 0 ? handleCreateQuestion : resetFilters}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700"
          >
            {questions.length === 0 ? "Create Question" : "Clear Filters"}
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {paginatedQuestions.map((question) => (
            <QuestionCard
              key={question.id}
              question={question}
              onDuplicate={handleDuplicateQuestion}
              onToggleStatus={handleToggleQuestion}
              processing={Boolean(processingId)}
              levelName={
                levels.find((level) => level.id === question.levelId)?.name || "Unknown Level"
              }
              topicName={
                topics.find((topic) => topic.id === question.topicId)?.title || "Unknown Topic"
              }
              onPreview={handlePreviewQuestion}
              onEdit={handleEditQuestion}
            />
          ))}
        </div>
      )}
      {modalOpen && (
        <QuestionModal
          levels={levels}
          topics={topics}
          mode={modalMode}
          initialData={initialQuestionData}
          onClose={() => {
            setModalOpen(false);
            setInitialQuestionData(null);
            setEditingQuestionId(null);
          }}
          onSave={handleSaveQuestion}
        />
      )}
      {previewQuestion && (
        <QuestionPreviewModal
          key={previewQuestion.id}
          questionId={previewQuestion.id}
          onClose={() => setPreviewQuestion(null)}
        />
      )}
      {importModalOpen && (
        <QuestionImportModal
          levels={levels}
          topics={topics}
          onClose={() => setImportModalOpen(false)}
          onImport={handleImportQuestions}
        />
      )}
    </div>
  );
};

export default QuestionBank;
