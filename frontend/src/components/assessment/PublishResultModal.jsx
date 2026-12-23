import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Send,
  AlertCircle,
} from "lucide-react";

import {
  publishResult,
} from "../../services/resultService";

export default function PublishResultModal({
  submission,
  onClose,
  onPublished,
}) {
  const dialogRef = useRef(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  async function handlePublish() {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      await publishResult(submission.id);

      onPublished?.();
      onClose();
    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to publish result."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();

        if (!saving) onClose();
      }}
      className="fixed inset-0 m-auto w-[92%] max-w-md rounded-2xl bg-white p-6 shadow-xl backdrop:bg-black/50"
    >
      <div className="space-y-4">

        <div className="flex size-14 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
          <Send size={26} />
        </div>

        <h2 className="text-xl font-bold">
          Publish Result?
        </h2>

        <p className="text-sm text-slate-600">
          The student will be able to view their
          marks and teacher remarks.
        </p>

        <div className="space-y-2 rounded-xl bg-slate-50 p-4">

          <p className="font-semibold">
            {submission.assessmentTitle}
          </p>

          <p className="text-sm text-slate-500">
            {submission.studentName}
          </p>

          <p className="text-2xl font-bold text-indigo-600">
            {submission.obtainedMarks}
            /{submission.totalMarks}
          </p>
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">

          <AlertCircle
            size={20}
            className="shrink-0"
          />

          Published results cannot be edited
          in this version.
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="flex gap-3">

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 p-3 font-semibold"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handlePublish}
            className="flex-1 rounded-xl bg-indigo-600 p-3 font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Publishing..." : "Publish"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
