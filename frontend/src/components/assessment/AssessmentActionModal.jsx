import { useEffect, useRef, useState } from "react";

import {
  X,
  Send,
  Lock,
  Archive,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

const ACTION_CONFIG = {
  publish: {
    title: "Publish Assessment",
    button: "Publish Now",
    icon: Send,
    color: "bg-indigo-600 hover:bg-indigo-700",
    description:
      "This assessment will become available to eligible students according to its schedule.",
    warning:
      "Published questions, marks and eligible students will be locked. You cannot edit this assessment after publishing.",
  },

  close: {
    title: "Close Assessment",
    button: "Close Assessment",
    icon: Lock,
    color: "bg-amber-600 hover:bg-amber-700",
    description:
      "This assessment will be closed to further participation once student-side enforcement is implemented.",
    warning:
      "Closing an assessment cannot be reversed.",
  },

  archive: {
    title: "Archive Assessment",
    button: "Archive Assessment",
    icon: Archive,
    color: "bg-slate-700 hover:bg-slate-800",
    description:
      "Move this assessment to your historical records.",
    warning:
      "Existing submissions and results will be preserved.",
  },
};

export default function AssessmentActionModal({
  assessment,
  action,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  const submittingRef = useRef(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const config = ACTION_CONFIG[action];

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  if (!config || !assessment) return null;

  const Icon = config.icon;

  const handleClose = () => {
    if (!submittingRef.current) {
      onClose();
    }
  };

  const handleConfirm = async () => {
    if (submittingRef.current) return;

    submittingRef.current = true;

    setLoading(true);
    setError("");

    try {
      await onConfirm(
        assessment,
        action,
      );

      onClose();
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.message ||
          "Unable to complete this action.",
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-900/50"
    >
      <div className="flex items-center justify-between border-b border-slate-100 p-5">
        <h2 className="text-lg font-semibold text-slate-900">
          {config.title}
        </h2>

        <button
          type="button"
          onClick={handleClose}
          disabled={loading}
          aria-label="Close dialog"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
        >
          <X size={20} />
        </button>
      </div>

      <div className="space-y-5 p-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Icon size={26} />
        </div>

        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            {assessment.title}
          </h3>

          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {config.description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
          <div>
            <p className="text-xs text-slate-500">
              Total Marks
            </p>

            <p className="mt-1 font-semibold">
              {assessment.totalMarks}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Current Status
            </p>

            <p className="mt-1 font-semibold capitalize">
              {assessment.status}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50 p-4">
          <AlertTriangle
            size={20}
            className="shrink-0 text-amber-600"
          />

          <p className="text-sm text-amber-800">
            {config.warning}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-100 p-5">
        <button
          type="button"
          onClick={handleClose}
          disabled={loading}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={loading}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 ${config.color}`}
        >
          {loading ? (
            <LoaderCircle
              size={17}
              className="animate-spin"
            />
          ) : (
            <Icon size={17} />
          )}

          {loading ? "Processing..." : config.button}
        </button>
      </div>
    </dialog>
  );
}
