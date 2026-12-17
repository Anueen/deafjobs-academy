import { useEffect, useRef, useState } from "react";

import { X, Save, Settings2, LoaderCircle, AlertCircle } from "lucide-react";

// QUESTION COMPONENTS
import QuestionBasicFields from "./QuestionBasicFields";
import ChoiceFields from "./ChoiceFields";
import TrueFalseFields from "./TrueFalseFields";
import FillBlankFields from "./FillBlankFields";
import MatchingFields from "./MatchingFields";
import WordConversionFields from "./WordConversionFields";
import WordOrderingFields from "./WordOrderingFields";
import PictureFields from "./PictureFields";
import WrittenAnswerFields from "./WrittenAnswerFields";

// CONSTANTS
import { createQuestionDefaults, createTypeDefaults } from "../../../constants/questionDefaults";

import { QUESTION_TYPES } from "../../../constants/questionTypes";

// UTILITIES
import { validateQuestion } from "../../../utils/questionValidation";

import { buildQuestionPayload } from "../../../utils/questionPayload";

const QuestionModal = ({
  levels,
  topics,
  onClose,
  onSave,
  initialData = null,
  mode = "create",
}) => {
  const dialogRef = useRef(null);
  const errorRef = useRef(null);
  const submittingRef = useRef(false);

  // COMMON QUESTION DATA
  const [form, setForm] = useState(() =>
    initialData
      ? structuredClone(initialData.form)
      : createQuestionDefaults(levels.find((level) => level.active)?.id || ""),
  );

  const [typeData, setTypeData] = useState(() =>
    initialData ? structuredClone(initialData.typeData) : createTypeDefaults("mcq"),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const modalTitle =
    mode === "edit"
      ? "Edit Question"
      : mode === "duplicate"
        ? "Duplicate Question"
        : "Create Question";
  // OPEN NATIVE DIALOG
  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      dialog.close();
    };
  }, []);

  // SCROLL TO VALIDATION ERROR
  useEffect(() => {
    if (error) {
      errorRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });

      errorRef.current?.focus({
        preventScroll: true,
      });
    }
  }, [error]);

  // UPDATE COMMON FIELDS
  const handleChange = (updates) => {
    setError("");

    setForm((previous) => ({
      ...previous,
      ...updates,
    }));
  };

  // UPDATE TYPE-SPECIFIC FIELDS
  const handleTypeDataChange = (updates) => {
    setError("");

    setTypeData((previous) => ({
      ...previous,
      ...updates,
    }));
  };

  // CHANGE QUESTION TYPE
  const handleTypeChange = (type) => {
    if (type === form.type) return;

    setError("");

    setForm((previous) => ({
      ...previous,
      type,
      imageUrl: null,
    }));

    setTypeData(createTypeDefaults(type));
  };

  // CLOSE MODAL
  const handleClose = () => {
    if (submittingRef.current) return;

    onClose();
  };

  // SAVE QUESTION
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submittingRef.current) return;

    setError("");

    const validationError = validateQuestion(form, typeData);

    if (validationError) {
      setError(validationError);
      return;
    }

    submittingRef.current = true;
    setSaving(true);

    try {
      const payload = buildQuestionPayload(form, typeData);

      await onSave(payload);

      onClose();
    } catch (err) {
      const response = err.response?.data;

      const validationMessages = Array.isArray(response?.errors)
        ? response.errors.map((item) => `${item.field || "Question"}: ${item.message}`).join(" | ")
        : "";

      setError(
        validationMessages || response?.message || err.message || "Unable to save question.",
      );
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  };

  const selectedType = QUESTION_TYPES.find((type) => type.value === form.type);

  const isPictureQuestion = ["picture_identification", "picture_description"].includes(form.type);

  const isWrittenQuestion = [
    "short_answer",
    "sentence_correction",
    "paragraph",
    "picture_description",
  ].includes(form.type);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="question-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-900/60"
    >
      <form onSubmit={handleSubmit} className="flex max-h-[92dvh] flex-col">
        {/* MODAL HEADER */}
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 p-5 sm:p-6">
          <div>
            <h2 id="question-modal-title" className="text-xl font-bold text-slate-900">
              {modalTitle}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {mode === "edit"
                ? "Update the existing question."
                : mode === "duplicate"
                  ? "Create a copy of an existing question."
                  : "Add a new question to your question bank."}
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            aria-label="Close question form"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
          >
            <X size={22} />
          </button>
        </header>

        {/* SCROLLABLE BODY */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          <fieldset disabled={saving} className="min-w-0 space-y-6 disabled:opacity-70">
            {/* COMMON FIELDS */}
            <QuestionBasicFields
              form={form}
              levels={levels}
              topics={topics}
              onChange={handleChange}
              onTypeChange={handleTypeChange}
            />

            {/* QUESTION CONFIGURATION */}
            <section className="space-y-5 border-t border-slate-200 pt-6">
              <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                <Settings2 size={18} />
                {selectedType?.label} Configuration
              </h3>

              {/* PICTURE FIELDS */}
              {isPictureQuestion && (
                <PictureFields imageUrl={form.imageUrl} onChange={handleChange} />
              )}

              {/* CHOICE QUESTIONS */}
              {["mcq", "multiple_select", "picture_identification"].includes(form.type) && (
                <ChoiceFields type={form.type} data={typeData} onChange={handleTypeDataChange} />
              )}

              {/* TRUE OR FALSE */}
              {form.type === "true_false" && (
                <TrueFalseFields data={typeData} onChange={handleTypeDataChange} />
              )}

              {/* FILL IN THE BLANKS */}
              {form.type === "fill_blank" && (
                <FillBlankFields data={typeData} onChange={handleTypeDataChange} />
              )}

              {/* MATCHING */}
              {form.type === "matching" && (
                <MatchingFields data={typeData} onChange={handleTypeDataChange} />
              )}

              {/* WORD CONVERSION */}
              {form.type === "word_conversion" && (
                <WordConversionFields data={typeData} onChange={handleTypeDataChange} />
              )}

              {/* WORD ORDERING */}
              {form.type === "word_ordering" && (
                <WordOrderingFields data={typeData} onChange={handleTypeDataChange} />
              )}

              {/* WRITTEN ANSWERS */}
              {isWrittenQuestion && (
                <WrittenAnswerFields
                  type={form.type}
                  data={typeData}
                  onChange={handleTypeDataChange}
                />
              )}
            </section>

            {/* EXPLANATION */}
            <label className="block border-t border-slate-200 pt-6 text-sm font-medium text-slate-700">
              Explanation (Optional)
              <textarea
                rows={3}
                maxLength={2000}
                value={form.explanation}
                onChange={(e) =>
                  handleChange({
                    explanation: e.target.value,
                  })
                }
                placeholder="Explain the correct answer..."
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
              />
            </label>

            {/* ACTIVE STATUS */}
            <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-slate-50 p-4">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) =>
                  handleChange({
                    active: e.target.checked,
                  })
                }
                className="size-4 accent-indigo-600"
              />

              <span>
                <span className="block text-sm font-medium text-slate-700">Active Question</span>

                <span className="mt-1 block text-xs text-slate-500">
                  Available for future assessments.
                </span>
              </span>
            </label>
          </fieldset>

          {/* ERROR MESSAGE */}
          {error && (
            <div
              ref={errorRef}
              tabIndex={-1}
              role="alert"
              className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
            >
              <AlertCircle size={20} className="shrink-0" />

              <p className="break-words text-sm">{error}</p>
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <footer className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-slate-200 bg-white p-5">
          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? <LoaderCircle size={18} className="animate-spin" /> : <Save size={18} />}

            {saving
              ? "Saving..."
              : mode === "edit"
                ? "Update Question"
                : mode === "duplicate"
                  ? "Save Duplicate"
                  : "Save Question"}
          </button>
        </footer>
      </form>
    </dialog>
  );
};

export default QuestionModal;
