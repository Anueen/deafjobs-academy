import { useEffect, useRef, useState } from "react";

import {
  X,
  ClipboardList,
  Users,
  ListChecks,
  Settings,
  Save,
  LoaderCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import AssessmentBasicFields from "./AssessmentBasicFields";
import AssessmentAudience from "./AssessmentAudience";
import QuestionSelection from "./QuestionSelection";
import AssessmentSettings from "./AssessmentSettings";

import { createAssessmentDefaults } from "../../../constants/assessmentDefaults";

import { validateAssessment } from "../../../utils/assessmentValidation";

import { buildAssessmentPayload, mapAssessmentToForm } from "../../../utils/assessmentPayload";

const steps = [
  {
    title: "Basic Details",
    icon: ClipboardList,
  },
  {
    title: "Audience",
    icon: Users,
  },
  {
    title: "Questions",
    icon: ListChecks,
  },
  {
    title: "Settings",
    icon: Settings,
  },
];

const typeLabels = {
  assignment: "Assignment",
  homework: "Homework",
  test: "Test",
  exam: "Examination",
};

export default function AssessmentModal({
  type = "assignment",
  mode = "create",
  initialData = null,
  levels = [],
  topics = [],
  questions = [],
  batches = [],
  students = [],
  enrollments = [],
  onClose,
  onSave,
}) {
  const dialogRef = useRef(null);

  const submittingRef = useRef(false);

  const [step, setStep] = useState(0);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [form, setForm] = useState(() =>
    initialData ? mapAssessmentToForm(initialData) : createAssessmentDefaults(type),
  );

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  const updateForm = (patch) => {
    setForm((previous) => ({
      ...previous,
      ...patch,
    }));

    setError("");
  };

  const changeStep = (index) => {
    if (saving) return;

    setStep(Math.max(0, Math.min(steps.length - 1, index)));
  };

  const handleClose = () => {
    if (submittingRef.current) return;

    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submittingRef.current) return;

    if (step !== steps.length - 1) {
      changeStep(step + 1);
      return;
    }

    const validationError = validateAssessment(
      form,
      questions,
      topics,
      levels,
      batches,
      students,
      enrollments,
    );

    if (validationError) {
      setError(validationError);
      return;
    }

    submittingRef.current = true;

    setSaving(true);

    setError("");

    try {
      const payload = buildAssessmentPayload(form);

      await onSave(payload, initialData);

      onClose();
    } catch (err) {
      const response = err.response?.data;

      const fieldError = response?.errors?.[0];

      setError(
        fieldError
          ? `${fieldError.field}: ${fieldError.message}`
          : response?.message || err.message || "Unable to save assessment.",
      );
    } finally {
      submittingRef.current = false;

      setSaving(false);
    }
  };

  const assessmentLabel = typeLabels[form.type] ?? "Assessment";

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="m-auto max-h-[92dvh] w-[96%] max-w-6xl overflow-hidden rounded-2xl border-0 bg-white p-0 shadow-2xl backdrop:bg-slate-900/60"
    >
      <form onSubmit={handleSubmit} noValidate className="flex max-h-[92dvh] flex-col">
        {/* HEADER */}

        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {mode === "edit" ? "Edit" : "Create"} {assessmentLabel}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Configure and save your assessment as a draft.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close assessment form"
            disabled={saving}
            onClick={handleClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={22} />
          </button>
        </header>

        {/* STEP NAVIGATION */}

        <nav
          aria-label="Assessment creation steps"
          className="grid grid-cols-4 gap-2 border-b border-slate-200 bg-slate-50 p-3 sm:p-4"
        >
          {steps.map((item, index) => {
            const Icon = item.icon;

            const active = step === index;

            return (
              <button
                type="button"
                key={item.title}
                disabled={saving}
                aria-current={active ? "step" : undefined}
                onClick={() => changeStep(index)}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl p-3 text-xs font-medium sm:flex-row sm:text-sm ${
                  active ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                <Icon size={18} />

                <span>{item.title}</span>
              </button>
            );
          })}
        </nav>

        {/* FORM CONTENT */}

        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          <fieldset disabled={saving} className="min-w-0">
            {step === 0 && (
              <AssessmentBasicFields form={form} levels={levels} onChange={updateForm} />
            )}

            {step === 1 && (
              <AssessmentAudience
                form={form}
                batches={batches}
                students={students}
                enrollments={enrollments}
                onChange={updateForm}
              />
            )}

            {step === 2 && (
              <QuestionSelection
                form={form}
                questions={questions}
                topics={topics}
                onChange={updateForm}
              />
            )}

            {step === 3 && <AssessmentSettings form={form} onChange={updateForm} />}
          </fieldset>
        </div>

        {/* VALIDATION ERROR */}

        {error && (
          <div
            role="alert"
            className="mx-5 mb-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle size={18} className="shrink-0" />

            <span>{error}</span>
          </div>
        )}

        {/* FOOTER */}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white p-4 sm:px-6">
          <div>
            <p className="text-xs text-slate-500">
              Step {step + 1} of {steps.length}
            </p>

            <p className="text-sm font-semibold text-indigo-700">{form.totalMarks} Total Marks</p>
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => changeStep(step - 1)}
                className="flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium"
              >
                <ChevronLeft size={17} />
                Back
              </button>
            )}

            {step < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => changeStep(step + 1)}
                className="flex items-center gap-1 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Next
                <ChevronRight size={17} />
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}

                {saving ? "Saving..." : "Save Draft"}
              </button>
            )}
          </div>
        </footer>
      </form>
    </dialog>
  );
}
