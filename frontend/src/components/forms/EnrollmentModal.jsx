import { useEffect, useRef, useState } from "react";

import { X, UserPlus, Search, LoaderCircle } from "lucide-react";

const EnrollmentModal = ({ batch, students, enrollments, onClose, onSave }) => {
  const dialogRef = useRef(null);

  const [search, setSearch] = useState("");
  const [selectedUid, setSelectedUid] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const availableStudents = students.filter(
    (student) =>
      student.active &&
      !enrollments.some(
        (enrollment) => enrollment.studentUid === student.id && enrollment.batchId === batch.id,
      ),
  );

  const filteredStudents = availableStudents.filter((student) =>
    `${student.name} ${student.email}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedUid) {
      setError("Please select a student.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await onSave({
        studentUid: selectedUid,
        batchId: batch.id,
      });

      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to enroll student.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="enrollment-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-950/50"
    >
      <div className="flex items-center justify-between border-b border-slate-200 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
            <UserPlus size={24} />
          </div>

          <div>
            <h2 id="enrollment-title" className="font-bold text-slate-900">
              Enroll Student
            </h2>

            <p className="text-sm text-slate-500">{batch.name}</p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          disabled={saving}
          className="rounded-lg p-2 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

          <input
            aria-label="Search available students"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students..."
            className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <div className="max-h-72 space-y-2 overflow-y-auto">
          {filteredStudents.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500">No available students found.</p>
          )}

          {filteredStudents.map((student) => (
            <label
              key={student.id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${
                selectedUid === student.id
                  ? "border-indigo-500 bg-indigo-50"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name="student"
                value={student.id}
                checked={selectedUid === student.id}
                onChange={() => setSelectedUid(student.id)}
                disabled={saving}
                className="accent-indigo-600"
              />

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-600">
                {student.name?.charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0">
                <p className="font-medium text-slate-900">{student.name}</p>

                <p className="break-all text-xs text-slate-500">{student.email}</p>
              </div>
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || !selectedUid}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? <LoaderCircle size={18} className="animate-spin" /> : <UserPlus size={18} />}

            {saving ? "Enrolling..." : "Enroll Student"}
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default EnrollmentModal;
