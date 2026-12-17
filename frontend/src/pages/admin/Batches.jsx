import { useEffect, useState } from "react";

import {
  CalendarDays,
  CalendarClock,
  CheckCircle2,
  Layers,
  UserPlus,
  Users,
  Plus,
  Eye,
  Pencil,
  Search,
  LoaderCircle,
} from "lucide-react";

import BatchModal from "../../components/forms/BatchModal";
import EnrollmentModal from "../../components/forms/EnrollmentModal";
import BatchStudentsModal from "../../components/forms/BatchStudentsModal";

import {
  getEnrollments,
  enrollStudent,
  updateEnrollmentStatus,
} from "../../services/enrollmentService";

import { getStudents } from "../../services/studentService";

import {
  getBatches,
  createBatch,
  updateBatch,
  updateBatchStatus,
} from "../../services/batchService";

import { getLevels } from "../../services/levelService";

const statusStyles = {
  upcoming: "bg-blue-100 text-blue-700",
  active: "bg-green-100 text-green-700",
  completed: "bg-purple-100 text-purple-700",
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const Batches = () => {
  const [batches, setBatches] = useState([]);
  const [levels, setLevels] = useState([]);
  const [students, setStudents] = useState([]);
  const [enrollments, setEnrollments] = useState([]);

  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState(null);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [viewBatch, setViewBatch] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");

  const [updatingId, setUpdatingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // FETCH DATA
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [
          batchData,
          levelData,
          studentData,
          enrollmentData,
        ] = await Promise.all([
          getBatches(),
          getLevels(),
          getStudents(),
          getEnrollments(),
        ]);

        setBatches(batchData);
        setLevels(levelData);
        setStudents(studentData);
        setEnrollments(enrollmentData);
      } catch {
        setError("Unable to load batches.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const activeLevels = levels.filter((level) => level.active);

  // CREATE OR UPDATE BATCH
  const handleSaveBatch = async (data) => {
    const result = editingBatch
      ? await updateBatch(editingBatch.id, data)
      : await createBatch(data);

    setMessage(result.message);

    try {
      setBatches(await getBatches());
    } catch {
      setMessage("Batch saved. Please reload the page.");
    }
  };

  // ENROLL STUDENT
  const handleEnrollStudent = async (data) => {
    const result = await enrollStudent(data);

    setMessage(result.message);

    try {
      setEnrollments(await getEnrollments());
    } catch {
      setMessage("Student enrolled. Please reload the page.");
    }
  };

  // UPDATE ENROLLMENT STATUS
  const handleUpdateEnrollmentStatus = async (id, status) => {
    const result = await updateEnrollmentStatus(id, status);

    setEnrollments((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status }
          : item
      ),
    );

    setMessage(result.message);
  };

  // UPDATE BATCH STATUS
  const handleStatusChange = async (batch, status) => {
    if (batch.status === status) return;

    const confirmed = window.confirm(
      `Change ${batch.name} status to ${status}?`,
    );

    if (!confirmed) return;

    try {
      setUpdatingId(batch.id);
      setMessage("");

      const result = await updateBatchStatus(batch.id, status);

      setBatches((prev) =>
        prev.map((item) =>
          item.id === batch.id
            ? { ...item, status }
            : item
        ),
      );

      setMessage(result.message);
    } catch (err) {
      setMessage(
        err.response?.data?.message ||
          "Unable to update batch status.",
      );

      try {
        setBatches(await getBatches());
      } catch {
        setMessage("Unable to refresh batches. Reload the page.");
      }
    } finally {
      setUpdatingId(null);
    }
  };

  // FILTER BATCHES
  const filteredBatches = batches.filter((batch) => {
    const matchesSearch = batch.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      batch.status === statusFilter;

    const matchesLevel =
      levelFilter === "all" ||
      batch.levelId === levelFilter;

    return matchesSearch && matchesStatus && matchesLevel;
  });

  // STATISTICS
  const stats = [
    {
      title: "Total Batches",
      value: batches.length,
      icon: Layers,
      color: "bg-indigo-100 text-indigo-600",
    },
    {
      title: "Active Batches",
      value: batches.filter((b) => b.status === "active").length,
      icon: Users,
      color: "bg-green-100 text-green-600",
    },
    {
      title: "Upcoming Batches",
      value: batches.filter((b) => b.status === "upcoming").length,
      icon: CalendarClock,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Completed Batches",
      value: batches.filter((b) => b.status === "completed").length,
      icon: CheckCircle2,
      color: "bg-purple-100 text-purple-600",
    },
  ];

  // LOADING
  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-3 py-20 text-indigo-600"
      >
        <LoaderCircle className="animate-spin" />
        Loading batches...
      </div>
    );
  }

  // ERROR
  if (error) {
    return (
      <p
        role="alert"
        className="rounded-xl bg-red-50 p-4 text-red-600"
      >
        {error}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Batches
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Create and manage your academy batches.
          </p>
        </div>

        <button
          type="button"
          disabled={activeLevels.length === 0}
          onClick={() => {
            setEditingBatch(null);
            setMessage("");
            setModalOpen(true);
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Plus size={18} />
          Create Batch
        </button>
      </header>

      {/* MESSAGE */}
      {message && (
        <p
          role="status"
          className="rounded-xl bg-slate-100 p-4 text-sm text-slate-700"
        >
          {message}
        </p>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map(({ title, value, icon: Icon, color }) => (
          <div
            key={title}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className={`inline-flex rounded-xl p-3 ${color}`}>
              <Icon size={22} />
            </div>

            <p className="mt-4 text-sm text-slate-500">
              {title}
            </p>

            <h2 className="mt-1 text-3xl font-bold text-slate-900">
              {value}
            </h2>
          </div>
        ))}
      </div>

      {/* FILTERS */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            aria-label="Search batches"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search batches..."
            className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <select
          aria-label="Filter by level"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
        >
          <option value="all">All Levels</option>

          {levels.map((level) => (
            <option key={level.id} value={level.id}>
              {level.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
        >
          <option value="all">All Status</option>
          <option value="upcoming">Upcoming</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* BATCH CARDS */}
      {filteredBatches.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center">
          <div className="rounded-full bg-slate-100 p-5 text-slate-400">
            <CalendarDays size={36} />
          </div>

          <h3 className="mt-4 font-semibold text-slate-900">
            {batches.length === 0
              ? "No batches yet"
              : "No matching batches"}
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            {batches.length === 0
              ? "Create your first batch to get started."
              : "Try changing your search or filters."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {filteredBatches.map((batch) => (
            <article
              key={batch.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md"
            >
              {/* CARD HEADER */}
              <div className="flex items-start justify-between gap-3">
                <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
                  <Users size={24} />
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                    statusStyles[batch.status] ||
                    "bg-slate-100 text-slate-600"
                  }`}
                >
                  {batch.status}
                </span>
              </div>

              {/* BATCH NAME */}
              <h2 className="mt-5 text-lg font-bold text-slate-900">
                {batch.name}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {levels.find(
                  (level) => level.id === batch.levelId,
                )?.name || "Unknown Level"}
              </p>

              {/* ENROLLED STUDENT COUNT */}
              <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
                <Users size={18} />

                <span>
                  {
                    enrollments.filter(
                      (item) =>
                        item.batchId === batch.id &&
                        item.status === "enrolled",
                    ).length
                  }{" "}
                  Enrolled Students
                </span>
              </div>

              {/* BATCH DATES */}
              <div className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">
                    Start Date
                  </span>

                  <span className="font-medium">
                    {formatDate(batch.startDate)}
                  </span>
                </div>

                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">
                    End Date
                  </span>

                  <span className="font-medium">
                    {formatDate(batch.endDate)}
                  </span>
                </div>
              </div>

              {/* CHANGE BATCH STATUS */}
              <div className="mt-5 border-t border-slate-200 pt-4">
                <label
                  htmlFor={`status-${batch.id}`}
                  className="mb-2 block text-xs font-medium text-slate-500"
                >
                  Change Status
                </label>

                <select
                  id={`status-${batch.id}`}
                  value={batch.status}
                  disabled={updatingId !== null}
                  onChange={(e) =>
                    handleStatusChange(batch, e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm disabled:opacity-50"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              {/* ACTION BUTTONS */}
              <div className="mt-4 space-y-3">
                {/* ENROLL STUDENT */}
                <button
                  type="button"
                  disabled={
                    batch.status === "completed" ||
                    updatingId !== null
                  }
                  onClick={() => {
                    setMessage("");
                    setSelectedBatch(batch);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <UserPlus size={18} />
                  Enroll Student
                </button>

                {/* VIEW STUDENTS */}
                <button
                  type="button"
                  disabled={updatingId !== null}
                  onClick={() => setViewBatch(batch)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-600 hover:bg-indigo-100 disabled:opacity-50"
                >
                  <Eye size={18} />
                  View Students
                </button>

                {/* EDIT BATCH */}
                <button
                  type="button"
                  disabled={updatingId !== null}
                  onClick={() => {
                    setEditingBatch(batch);
                    setMessage("");
                    setModalOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <Pencil size={18} />
                  Edit Batch
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* CREATE AND EDIT BATCH MODAL */}
      {modalOpen && (
        <BatchModal
          levels={editingBatch ? levels : activeLevels}
          batch={editingBatch}
          onClose={() => {
            setModalOpen(false);
            setEditingBatch(null);
          }}
          onSave={handleSaveBatch}
        />
      )}

      {/* ENROLL STUDENT MODAL */}
      {selectedBatch && (
        <EnrollmentModal
          batch={selectedBatch}
          students={students}
          enrollments={enrollments}
          onClose={() => setSelectedBatch(null)}
          onSave={handleEnrollStudent}
        />
      )}

      {/* VIEW BATCH STUDENTS MODAL */}
      {viewBatch && (
        <BatchStudentsModal
          batch={viewBatch}
          students={students}
          enrollments={enrollments}
          onClose={() => setViewBatch(null)}
          onUpdateStatus={handleUpdateEnrollmentStatus}
        />
      )}
    </div>
  );
};

export default Batches;
