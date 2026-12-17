import { useEffect, useRef, useState } from "react";
import { X, LoaderCircle, Save } from "lucide-react";

const TopicModal = ({ levels, topic, defaultLevel, onClose, onSave }) => {
  const dialogRef = useRef(null);

  const [form, setForm] = useState({
    levelId: topic?.levelId || defaultLevel || "level-1",
    title: topic?.title || "",
    order: topic?.order || 1,
    active: topic?.active ?? true,
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : type === "number" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.title.trim().length < 2) {
      setError("Please enter a valid topic title.");
      return;
    }

    try {
      setSaving(true);

      await onSave({
        ...form,
        title: form.title.trim(),
      });

      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save topic.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="topic-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)]
      max-w-lg overflow-y-auto rounded-2xl bg-white
      p-0 shadow-2xl backdrop:bg-slate-950/50
      backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between border-b border-slate-200 p-5">
        <div>
          <h2 id="topic-modal-title" className="text-xl font-bold text-slate-900">
            {topic ? "Edit Topic" : "Add New Topic"}
          </h2>

          <p className="mt-1 text-sm text-slate-500">Manage your grammar syllabus.</p>
        </div>

        <button
          type="button"
          aria-label="Close modal"
          disabled={saving}
          onClick={onClose}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 p-5">
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="levelId" className="mb-2 block text-sm font-medium">
            Select Level
          </label>

          <select
            id="levelId"
            name="levelId"
            value={form.levelId}
            onChange={handleChange}
            required
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-indigo-500"
          >
            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.name} — {level.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="title" className="mb-2 block text-sm font-medium">
            Topic Title
          </label>

          <input
            id="title"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="Example: Alphabets"
            minLength={2}
            maxLength={150}
            required
            className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label htmlFor="order" className="mb-2 block text-sm font-medium">
            Display Order
          </label>

          <input
            id="order"
            name="order"
            type="number"
            min="1"
            max="100"
            step="1"
            value={form.order}
            onChange={handleChange}
            required
            className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-slate-50 p-4">
          <input
            type="checkbox"
            name="active"
            checked={form.active}
            onChange={handleChange}
            className="h-5 w-5 accent-indigo-600"
          />

          <div>
            <p className="text-sm font-medium">Active Topic</p>

            <p className="text-xs text-slate-500">Available for future assessments.</p>
          </div>
        </label>

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-medium hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? <LoaderCircle size={18} className="animate-spin" /> : <Save size={18} />}

            {saving ? "Saving..." : "Save Topic"}
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default TopicModal;
