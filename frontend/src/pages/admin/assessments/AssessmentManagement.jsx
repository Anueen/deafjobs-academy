import { useCallback, useEffect, useState } from "react";

import {
  Plus,
  Search,
  RefreshCw,
  ClipboardList,
  FilePenLine,
  CircleCheck,
  Archive,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import AssessmentCard from "../../../components/assessment/AssessmentCard";

import AssessmentDetailsModal from "../../../components/assessment/AssessmentDetailsModal";
import AssessmentActionModal from "../../../components/assessment/AssessmentActionModal";
import AssessmentModal from "../../../components/assessment/builder/AssessmentModal";

import Pagination from "../../../components/common/Pagination";

import {
  getAssessments,
  createAssessment,
  updateAssessment,
  deleteAssessment,
  publishAssessment,
  closeAssessment,
  archiveAssessment,
} from "../../../services/assessmentService";

import { getLevels, getTopics } from "../../../services/levelService";

import { getQuestions } from "../../../services/questionService";

import { getBatches } from "../../../services/batchService";

import { getStudents } from "../../../services/studentService";

import { getEnrollments } from "../../../services/enrollmentService";

const typeLabels = {
  assignment: "Assignment",
  homework: "Homework",
  test: "Test",
  exam: "Examination",
};

const pageTitles = {
  assignment: "Assignments",
  homework: "Homework",
  test: "Tests",
  exam: "Examinations",
};

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>

        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

export default function AssessmentManagement({ type = "assignment" }) {
  const [assessments, setAssessments] = useState([]);
  const [levels, setLevels] = useState([]);
  const [topics, setTopics] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [batches, setBatches] = useState([]);
  const [students, setStudents] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [actionModal, setActionModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modeFilter, setModeFilter] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const [modalMode, setModalMode] = useState(null);

  const [editingAssessment, setEditingAssessment] = useState(null);

  const [viewingAssessment, setViewingAssessment] = useState(null);

  const [processingId, setProcessingId] = useState(null);

  const label = typeLabels[type];

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [
        assessmentData,
        levelData,
        topicData,
        questionData,
        batchData,
        studentData,
        enrollmentData,
      ] = await Promise.all([
        getAssessments(),
        getLevels(),
        getTopics(),
        getQuestions(),
        getBatches(),
        getStudents(),
        getEnrollments(),
      ]);

      setAssessments(assessmentData);
      setLevels(levelData);
      setTopics(topicData);
      setQuestions(questionData);
      setBatches(batchData);
      setStudents(studentData);
      setEnrollments(enrollmentData);

      return true;
    } catch (err) {
      console.error("Assessment loading failed", err);

      setError("Unable to load assessment data.");

      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // FILTER BY MODULE

  const moduleAssessments = assessments.filter((assessment) => assessment.type === type);

  const levelMap = new Map(levels.map((level) => [level.id, `${level.name} - ${level.title}`]));

  // STATISTICS

  const stats = {
    total: moduleAssessments.length,

    drafts: moduleAssessments.filter((item) => item.status === "draft").length,

    published: moduleAssessments.filter((item) => item.status === "published").length,

    archived: moduleAssessments.filter(
      (item) => item.status === "closed" || item.status === "archived",
    ).length,
  };

  // SEARCH AND FILTER

  const filteredAssessments = moduleAssessments.filter((assessment) => {
    const searchText = [assessment.title, assessment.description, levelMap.get(assessment.levelId)]
      .join(" ")
      .toLowerCase();

    const mode = assessment.submissionMode === "photo" ? "photo" : assessment.questionMode;

    return (
      searchText.includes(search.trim().toLowerCase()) &&
      (!levelFilter || assessment.levelId === levelFilter) &&
      (!statusFilter || assessment.status === statusFilter) &&
      (!modeFilter || mode === modeFilter)
    );
  });

  // PAGINATION

  const totalPages = Math.max(1, Math.ceil(filteredAssessments.length / pageSize));

  const safePage = Math.min(currentPage, totalPages);

  const paginatedAssessments = filteredAssessments.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const resetFilters = () => {
    setSearch("");
    setLevelFilter("");
    setStatusFilter("");
    setModeFilter("");
    setCurrentPage(1);
  };

  // CREATE MODAL

  const handleCreate = () => {
    setError("");
    setMessage("");
    setEditingAssessment(null);
    setModalMode("create");
  };

  // EDIT MODAL

  const handleEdit = (assessment) => {
    if (assessment.status !== "draft") return;

    setError("");
    setMessage("");
    setEditingAssessment(assessment);
    setModalMode("edit");
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingAssessment(null);
  };

  // SAVE ASSESSMENT

  const handleSave = async (payload, initialData) => {
    setError("");
    setMessage("");

    if (modalMode === "edit" && initialData) {
      await updateAssessment(initialData.id, payload, initialData.version);

      setMessage(`${label} updated successfully.`);
    } else {
      await createAssessment(payload);

      setMessage(`${label} created successfully.`);
    }

    setCurrentPage(1);

    await fetchData();
  };

  // DELETE DRAFT

  const handleDelete = async (assessment) => {
    if (processingId || assessment.status !== "draft") {
      return;
    }

    const confirmed = window.confirm(`Delete "${assessment.title}"? This action cannot be undone.`);

    if (!confirmed) return;

    setProcessingId(assessment.id);
    setError("");
    setMessage("");

    try {
      await deleteAssessment(assessment.id);

      setMessage(`${label} deleted successfully.`);

      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || `Unable to delete ${label.toLowerCase()}.`);
    } finally {
      setProcessingId(null);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 " +
    "bg-white px-3 py-2.5 text-sm outline-none " +
    "focus:border-indigo-500";
  const openActionModal = (assessment, action) => {
    setActionModal({
      assessment,
      action,
    });
  };

  const handleAssessmentAction = async (assessment, action) => {
    setProcessingId(assessment.id);

    try {
      let result;

      switch (action) {
        case "publish":
          result = await publishAssessment(assessment.id, assessment.version);
          break;

        case "close":
          result = await closeAssessment(assessment.id, assessment.version);
          break;

        case "archive":
          result = await archiveAssessment(assessment.id, assessment.version);
          break;

        default:
          throw new Error("Invalid assessment action.");
      }

      setMessage(result.message || "Assessment updated successfully.");

      // Refresh after a successful backend action.
      // A refresh failure must not report publishing as failed.

      try {
        await fetchData();
      } catch (refreshError) {
        console.error("Assessment refresh failed:", refreshError);

        setMessage("Assessment updated. Refresh the dashboard to see the latest status.");
      }

      return result;
    } finally {
      setProcessingId(null);
    }
  };
  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{pageTitles[type]}</h1>

          <p className="mt-1 text-sm text-slate-500">
            Create and manage {pageTitles[type].toLowerCase()} for your students.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Refresh assessments"
            onClick={fetchData}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 disabled:opacity-40"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>

          <button
            type="button"
            onClick={handleCreate}
            disabled={loading || Boolean(error)}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            <Plus size={18} />
            Create {label}
          </button>
        </div>
      </div>

      {/* MESSAGES */}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={19} />

          <span className="flex-1">{error}</span>

          <button type="button" onClick={fetchData} className="font-semibold">
            Retry
          </button>
        </div>
      )}

      {message && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CircleCheck size={19} />

          <span className="flex-1">{message}</span>

          <button type="button" onClick={() => setMessage("")}>
            Dismiss
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          title="Total"
          value={stats.total}
          icon={ClipboardList}
          color="bg-indigo-50 text-indigo-600"
        />

        <StatCard
          title="Drafts"
          value={stats.drafts}
          icon={FilePenLine}
          color="bg-amber-50 text-amber-600"
        />

        <StatCard
          title="Published"
          value={stats.published}
          icon={CircleCheck}
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Closed / Archived"
          value={stats.archived}
          icon={Archive}
          color="bg-slate-100 text-slate-600"
        />
      </div>

      {/* FILTERS */}

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search size={17} className="absolute left-3 top-3 text-slate-400" />

            <input
              value={search}
              placeholder={`Search ${pageTitles[type].toLowerCase()}...`}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className={`${inputClass} pl-9`}
            />
          </div>

          <select
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={inputClass}
          >
            <option value="">All Levels</option>

            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={inputClass}
          >
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="closed">Closed</option>
            <option value="archived">Archived</option>
          </select>

          <select
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className={inputClass}
          >
            <option value="">All Question Modes</option>
            <option value="fixed">Fixed Questions</option>

            {type !== "homework" && <option value="random">Random Questions</option>}

            {type === "homework" && <option value="photo">Photo Submission</option>}
          </select>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-slate-500">{filteredAssessments.length} results</p>

          <button
            type="button"
            onClick={resetFilters}
            className="text-sm font-medium text-indigo-600"
          >
            Reset Filters
          </button>
        </div>
      </section>

      {/* LOADING */}

      {loading ? (
        <div className="flex min-h-64 items-center justify-center">
          <LoaderCircle size={32} className="animate-spin text-indigo-600" />
        </div>
      ) : filteredAssessments.length ? (
        <>
          <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {paginatedAssessments.map((assessment) => (
              <AssessmentCard
                key={assessment.id}
                assessment={assessment}
                levelName={levelMap.get(assessment.levelId) ?? "Unknown Level"}
                onView={setViewingAssessment}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onPublish={(assessment) => openActionModal(assessment, "publish")}
                onClose={(assessment) => openActionModal(assessment, "close")}
                onArchive={(assessment) => openActionModal(assessment, "archive")}
                processing={Boolean(processingId)}
              />
            ))}
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredAssessments.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(Number(size));
              setCurrentPage(1);
            }}
          />
        </>
      ) : !error ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50">
            <ClipboardList size={32} className="text-indigo-500" />
          </div>

          <h3 className="mt-5 text-lg font-semibold">
            {moduleAssessments.length
              ? "No matching results"
              : `No ${pageTitles[type].toLowerCase()} yet`}
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            {moduleAssessments.length
              ? "Try changing your search or filters."
              : `Create your first ${label.toLowerCase()} to get started.`}
          </p>

          <button
            type="button"
            onClick={moduleAssessments.length ? resetFilters : handleCreate}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white"
          >
            {moduleAssessments.length ? "Reset Filters" : `Create ${label}`}
          </button>
        </div>
      ) : null}

      {/* CREATE / EDIT MODAL */}

      {modalMode && (
        <AssessmentModal
          key={editingAssessment?.id ?? "create"}
          type={type}
          mode={modalMode}
          initialData={editingAssessment}
          levels={levels}
          topics={topics}
          questions={questions}
          batches={batches}
          students={students}
          enrollments={enrollments}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}

      {/* DETAILS MODAL */}

      {viewingAssessment && (
        <AssessmentDetailsModal
          assessment={viewingAssessment}
          levels={levels}
          topics={topics}
          questions={questions}
          batches={batches}
          students={students}
          onClose={() => setViewingAssessment(null)}
        />
      )}
      {actionModal && (
        <AssessmentActionModal
          assessment={actionModal.assessment}
          action={actionModal.action}
          onConfirm={handleAssessmentAction}
          onClose={() => setActionModal(null)}
        />
      )}
    </div>
  );
}
