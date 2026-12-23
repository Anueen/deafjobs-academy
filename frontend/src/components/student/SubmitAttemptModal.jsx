import { useEffect, useRef, useId } from "react";

import {
  ClipboardCheck,
  AlertTriangle,
  LoaderCircle,
  X,
  CheckCircle2,
  CircleHelp,
  ListChecks,
  LockKeyhole,
  ArrowLeft,
  Send,
} from "lucide-react";

export default function SubmitAttemptModal({
  questionCount,
  answeredCount,
  submitting,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);

  const titleId = useId();
  const descriptionId = useId();

  const unanswered = Math.max(0, questionCount - answeredCount);

  const allAnswered = questionCount > 0 && unanswered === 0;

  const progress = questionCount
    ? Math.min(100, Math.round((answeredCount / questionCount) * 100))
    : 0;

  const stats = [
    {
      label: "Total",
      value: questionCount,
      icon: ListChecks,
      style: "bg-slate-100 text-slate-700",
    },
    {
      label: "Answered",
      value: answeredCount,
      icon: CheckCircle2,
      style: "bg-green-50 text-green-700",
    },
    {
      label: "Unanswered",
      value: unanswered,
      icon: CircleHelp,
      style: "bg-orange-50 text-orange-700",
    },
  ];

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      dialog?.close();
    };
  }, []);

  const handleClose = () => {
    if (!submitting) {
      onClose();
    }
  };

  const handleConfirm = () => {
    if (!submitting) {
      onConfirm();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={submitting}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-auto
        max-h-[calc(100dvh-2rem)]
        w-[calc(100%-2rem)] max-w-lg
        overflow-y-auto rounded-3xl bg-white
        p-0 shadow-2xl
        backdrop:bg-slate-900/60
        backdrop:backdrop-blur-sm"
    >
      {/* HEADER */}

      <div className="relative bg-linear-to-b from-indigo-100 to-indigo-50 px-5 pt-7 pb-6 text-center sm:px-7">
        <button
          type="button"
          aria-label="Close confirmation"
          disabled={submitting}
          onClick={handleClose}
          className="absolute top-3 right-3 flex size-10 items-center justify-center rounded-xl text-slate-500 hover:bg-white/80 disabled:opacity-40"
        >
          <X size={21} />
        </button>

        <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-white text-indigo-600 shadow-sm">
          <ClipboardCheck size={40} strokeWidth={1.8} />
        </div>

        <h2 id={titleId} className="mt-4 text-2xl font-extrabold text-indigo-950 sm:text-3xl">
          Ready to Submit?
        </h2>

        <p id={descriptionId} className="mt-2 text-sm leading-relaxed text-indigo-700">
          Check your answers before submitting.
        </p>
      </div>

      {/* MAIN CONTENT */}

      <div className="space-y-5 p-5 sm:p-6">
        {/* STATISTICS */}

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {stats.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className={`flex min-w-0 flex-col items-center gap-2 rounded-2xl px-2 py-4 text-center sm:p-4 ${item.style}`}
              >
                <Icon size={23} />

                <p className="text-2xl font-extrabold tabular-nums sm:text-3xl">{item.value}</p>

                <p className="text-xs font-medium">{item.label}</p>
              </div>
            );
          })}
        </div>

        {/* ANSWER COMPLETION */}

        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-700">Answer completion</p>

            <span className="text-sm font-bold text-indigo-600">{progress}%</span>
          </div>

          <div
            role="progressbar"
            aria-label="Answer completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-2.5 overflow-hidden rounded-full bg-indigo-100"
          >
            <div
              className="h-full rounded-full bg-indigo-600 transition-all motion-reduce:transition-none"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>
        </div>

        {/* ANSWER STATUS */}

        {allAnswered ? (
          <div className="flex items-start gap-3 rounded-2xl border border-green-100 bg-green-50 p-4">
            <CheckCircle2 size={24} className="shrink-0 text-green-600" />

            <div>
              <h3 className="text-sm font-bold text-green-800">All questions answered</h3>

              <p className="mt-1 text-sm leading-relaxed text-green-700">
                You can now submit your assessment.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50 p-4">
            <AlertTriangle size={24} className="shrink-0 text-amber-600" />

            <div>
              <h3 className="text-sm font-bold text-amber-800">
                {answeredCount === 0
                  ? "No answers yet"
                  : `${unanswered} unanswered ${unanswered === 1 ? "question" : "questions"}`}
              </h3>

              <p className="mt-1 text-sm leading-relaxed text-amber-700">
                You can go back and complete your answers before submitting.
              </p>
            </div>
          </div>
        )}

        {/* FINAL SUBMISSION NOTICE */}

        <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
          <LockKeyhole size={20} className="shrink-0 text-slate-500" />

          <p className="text-sm leading-relaxed text-slate-600">
            You cannot change your answers after submitting this attempt.
          </p>
        </div>

        {/* ACTION BUTTONS */}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            autoFocus
            disabled={submitting}
            onClick={handleClose}
            className="flex min-h-13 items-center justify-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowLeft size={18} className="shrink-0" />
            Keep Working
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="flex min-h-13 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-3 text-sm font-bold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <LoaderCircle size={19} className="shrink-0 animate-spin" />
            ) : (
              <Send size={18} className="shrink-0" />
            )}

            {submitting ? "Submitting..." : "Submit Now"}
          </button>
        </div>

        {/* SUBMISSION LOADING */}

        {submitting && (
          <p role="status" className="text-center text-xs font-medium text-indigo-600">
            Submitting your answers. Please wait...
          </p>
        )}
      </div>
    </dialog>
  );
}
