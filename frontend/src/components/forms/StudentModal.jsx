import { useEffect, useRef, useState } from "react";
import { X, UserPlus, Eye, EyeOff, LoaderCircle } from "lucide-react";

const StudentModal = ({ levels, student, onClose, onSave }) => {
  const dialogRef = useRef(null);

  const isEditing = Boolean(student);

  const [form, setForm] = useState({
    name: student?.name || "",
    email: student?.email || "",
    password: "",
    levelId: student?.levelId || levels[0]?.id || "",
  });

  const [showPassword, setShowPassword] = useState(false);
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

    if (form.name.trim().length < 2) {
      setError("Please enter a valid student name.");
      return;
    }

    try {
      setSaving(true);

      const data = {
        name: form.name.trim(),
        levelId: form.levelId,
      };

      if (!isEditing) {
        data.email = form.email.trim().toLowerCase();
        data.password = form.password;
      }

      await onSave(data);

      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create student account.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="student-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
            <UserPlus size={24} />
          </div>

          <div>
            <h2 id="student-modal-title" className="text-lg font-bold text-slate-900">
              {isEditing ? "Edit Student" : "Add New Student"}
            </h2>

            <p className="text-sm text-slate-500">Create a student login account.</p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          disabled={saving}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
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
          <label htmlFor="name" className="mb-2 block text-sm font-medium">
            Full Name
          </label>

          <input
            id="name"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Enter student name"
            minLength={2}
            maxLength={100}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-medium">
            Email Address
          </label>

          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            disabled={isEditing}
            placeholder="student@example.com"
            maxLength={254}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-2 block text-sm font-medium">
            Temporary Password
          </label>
          {!isEditing && (
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
                className={`${inputClass} pr-12`}
              />

              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          )}
          <p className="mt-2 text-xs text-slate-500">
            Share the password privately with the student.
          </p>
        </div>

        <div>
          <label htmlFor="levelId" className="mb-2 block text-sm font-medium">
            Assign Level
          </label>

          <select
            id="levelId"
            name="levelId"
            value={form.levelId}
            onChange={handleChange}
            required
            className={`${inputClass} bg-white`}
          >
            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.name} — {level.title}
              </option>
            ))}
          </select>
        </div>

        {/* Footer */}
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
            disabled={saving || levels.length === 0}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? <LoaderCircle size={18} className="animate-spin" /> : <UserPlus size={18} />}
            {saving ? "Saving..." : isEditing ? "Save Changes" : "Create Student"}
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default StudentModal;
