import { useEffect, useRef, useState } from "react";
import {
  X,
  KeyRound,
  Eye,
  EyeOff,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

const PasswordModal = ({ student, onClose, onSave }) => {
  const dialogRef = useRef(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const generatePassword = () => {
    const characters =
      "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";

    const values = crypto.getRandomValues(
      new Uint8Array(16)
    );

    const generated = Array.from(
      values,
      (value) => characters[value % characters.length]
    ).join("");

    setPassword(generated);
    setConfirmPassword(generated);
    setShowPassword(true);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setSaving(true);

      await onSave(student.id, password);

      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to change password."
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="password-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-amber-100 p-3 text-amber-600">
            <KeyRound size={24} />
          </div>

          <div>
            <h2
              id="password-modal-title"
              className="font-bold text-slate-900"
            >
              Change Password
            </h2>

            <p className="text-sm text-slate-500">
              {student.name}
            </p>
          </div>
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

      <form
        onSubmit={handleSubmit}
        className="space-y-5 p-5"
      >
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs text-slate-500">
            Student Email
          </p>

          <p className="mt-1 break-all text-sm font-medium text-slate-900">
            {student.email}
          </p>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor="new-password"
              className="text-sm font-medium"
            >
              New Password
            </label>

            <button
              type="button"
              disabled={saving}
              onClick={generatePassword}
              className="flex items-center gap-1 text-xs font-medium text-indigo-600"
            >
              <RefreshCw size={14} />
              Generate
            </button>
          </div>

          <div className="relative">
            <input
              id="new-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              disabled={saving}
              className={`${inputClass} pr-12`}
            />

            <button
              type="button"
              aria-label={
                showPassword ? "Hide password" : "Show password"
              }
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="confirm-password"
            className="mb-2 block text-sm font-medium"
          >
            Confirm Password
          </label>

          <input
            id="confirm-password"
            type={showPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) =>
              setConfirmPassword(e.target.value)
            }
            autoComplete="new-password"
            maxLength={128}
            required
            disabled={saving}
            className={inputClass}
          />
        </div>

        <p className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-700">
          Remember or securely copy the new password before
          saving. Existing passwords cannot be recovered.
          Share it privately with the student.
        </p>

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
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <KeyRound size={18} />
            )}

            {saving ? "Saving..." : "Change Password"}
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default PasswordModal;
