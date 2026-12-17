import { useEffect, useRef, useState } from "react";

import { X, Users, Search, LoaderCircle } from "lucide-react";

const statusStyles = {
  enrolled: "bg-green-100 text-green-700",
  completed: "bg-purple-100 text-purple-700",
  withdrawn: "bg-red-100 text-red-700",
};

const BatchStudentsModal = ({ batch, students, enrollments, onClose, onUpdateStatus }) => {
  const dialogRef = useRef(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const batchEnrollments = enrollments.filter((item) => item.batchId === batch.id);

  const studentList = batchEnrollments.map((item) => ({
    ...item,
    student: students.find((student) => student.id === item.studentUid),
  }));

  const filteredStudents = studentList.filter((item) => {
    const matchesSearch = `
      ${item.student?.name || ""}
      ${item.student?.email || ""}
      ${item.student?.studentId || ""}
    `
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesStatus = filter === "all" || item.status === filter;

    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (item, status) => {
    if (item.status === status) return;

    const confirmed = window.confirm(`Change enrollment status to ${status}?`);

    if (!confirmed) return;

    try {
      setUpdatingId(item.id);
      setError("");

      await onUpdateStatus(item.id, status);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update enrollment.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="batch-students-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!updatingId) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-950/50"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
            <Users size={24} />
          </div>

          <div>
            <h2 id="batch-students-title" className="text-lg font-bold text-slate-900">
              Batch Students
            </h2>

            <p className="text-sm text-slate-500">{batch.name}</p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Close modal"
          disabled={updatingId !== null}
          onClick={onClose}
          className="rounded-lg p-2 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      <div className="space-y-5 p-5">
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              title: "Total",
              value: batchEnrollments.length,
              color: "text-indigo-600",
            },
            {
              title: "Enrolled",
              value: batchEnrollments.filter((item) => item.status === "enrolled").length,
              color: "text-green-600",
            },
            {
              title: "Completed",
              value: batchEnrollments.filter((item) => item.status === "completed").length,
              color: "text-purple-600",
            },
            {
              title: "Withdrawn",
              value: batchEnrollments.filter((item) => item.status === "withdrawn").length,
              color: "text-red-600",
            },
          ].map((stat) => (
            <div key={stat.title} className="rounded-xl border border-slate-200 p-4">
              <p className="text-sm text-slate-500">{stat.title}</p>

              <h3 className={`mt-2 text-2xl font-bold ${stat.color}`}>{stat.value}</h3>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

            <input
              aria-label="Search enrolled students"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search students..."
              className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <select
            aria-label="Filter enrollment status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
          >
            <option value="all">All Status</option>
            <option value="enrolled">Enrolled</option>
            <option value="completed">Completed</option>
            <option value="withdrawn">Withdrawn</option>
          </select>
        </div>

        {/* Students Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-4">Student</th>
                <th className="p-4">Student ID</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-10 text-center text-slate-500">
                    No students found.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-600">
                          {item.student?.name?.charAt(0).toUpperCase() || "?"}
                        </div>

                        <div>
                          <p className="font-medium text-slate-900">
                            {item.student?.name || "Unknown Student"}
                          </p>

                          <p className="text-xs text-slate-500">{item.student?.email || "—"}</p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4 text-slate-600">{item.student?.studentId || "—"}</td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                          statusStyles[item.status] || "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td className="p-4">
                      {updatingId === item.id ? (
                        <LoaderCircle size={20} className="animate-spin text-indigo-600" />
                      ) : (
                        <select
                          aria-label={`Change enrollment status for ${
                            item.student?.name || "student"
                          }`}
                          value={item.status}
                          disabled={updatingId !== null}
                          onChange={(e) => handleStatusChange(item, e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          <option value="enrolled">Enrolled</option>

                          <option value="completed">Completed</option>

                          <option value="withdrawn">Withdrawn</option>
                        </select>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={updatingId !== null}
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default BatchStudentsModal;
