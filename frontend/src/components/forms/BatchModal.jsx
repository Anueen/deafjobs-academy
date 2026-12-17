import { useEffect, useRef, useState } from "react";
import { X, CalendarDays, LoaderCircle } from "lucide-react";

const BatchModal = ({ levels, batch, onClose, onSave }) => {
  const dialogRef = useRef(null);
  const isEditing = Boolean(batch);

  const [form, setForm] = useState({
    name: batch?.name || "",
    levelId: batch?.levelId || levels[0]?.id || "",
    startDate: batch?.startDate || "",
    endDate: batch?.endDate || "",
    status: batch?.status || "upcoming",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.endDate < form.startDate) {
      setError("End date cannot be before start date.");
      return;
    }

    try {
      setSaving(true);

      const data = {
        name: form.name.trim(),
        startDate: form.startDate,
        endDate: form.endDate,
      };

      if (!isEditing) {
        data.levelId = form.levelId;
        data.status = form.status;
      }

      await onSave(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save batch.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="batch-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-950/50"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
            <CalendarDays size={24} />
          </div>

          <div>
            <h2 id="batch-modal-title" className="text-lg font-bold text-slate-900">
              {isEditing ? "Edit Batch" : "Create New Batch"}
            </h2>

            <p className="text-sm text-slate-500">Organize students into batches.</p>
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

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5 p-5">
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="batch-name" className="mb-2 block text-sm font-medium">
            Batch Name
          </label>

          <input
            id="batch-name"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="January 2027 Batch"
            minLength={3}
            maxLength={100}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="batch-level" className="mb-2 block text-sm font-medium">
            Course Level
          </label>

          <select
            id="batch-level"
            name="levelId"
            disabled={isEditing}
            value={form.levelId}
            onChange={handleChange}
            required
            className={inputClass}
          >
            {levels
              .filter((level) => isEditing || level.active)
              .map((level) => (
                <option key={level.id} value={level.id}>
                  {level.name} — {level.title}
                </option>
              ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="start-date" className="mb-2 block text-sm font-medium">
              Start Date
            </label>

            <input
              id="start-date"
              type="date"
              name="startDate"
              value={form.startDate}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="end-date" className="mb-2 block text-sm font-medium">
              End Date
            </label>

            <input
              id="end-date"
              type="date"
              name="endDate"
              value={form.endDate}
              min={form.startDate || undefined}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="batch-status" className="mb-2 block text-sm font-medium">
            Batch Status
          </label>

          <select
            id="batch-status"
            name="status"
            value={form.status}
            disabled={isEditing}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="upcoming">Upcoming</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || (!isEditing && !form.levelId)}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving && <LoaderCircle size={18} className="animate-spin" />}
            {saving ? "Saving..." : isEditing ? "Save Changes" : "Create Batch"}{" "}
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default BatchModal;
