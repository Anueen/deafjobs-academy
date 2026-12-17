import { Plus, Trash2, CheckCircle2 } from "lucide-react";

import { createOption } from "../../../constants/questionDefaults";

const ChoiceFields = ({ type, data, onChange }) => {
  const isMultiple = type === "multiple_select";

  const options = data.options || [];

  const selectedAnswers = isMultiple
    ? data.correctAnswers || []
    : data.correctAnswer
      ? [data.correctAnswer]
      : [];

  // UPDATE OPTION TEXT
  const handleOptionChange = (id, text) => {
    onChange({
      options: options.map((option) => (option.id === id ? { ...option, text } : option)),
    });
  };

  // ADD OPTION
  const handleAddOption = () => {
    if (options.length >= 10) return;

    onChange({
      options: [...options, createOption()],
    });
  };

  // REMOVE OPTION
  const handleRemoveOption = (id) => {
    if (options.length <= 2) return;

    const updatedOptions = options.filter((option) => option.id !== id);

    if (isMultiple) {
      onChange({
        options: updatedOptions,

        correctAnswers: selectedAnswers.filter((answerId) => answerId !== id),
      });
    } else {
      onChange({
        options: updatedOptions,

        correctAnswer: data.correctAnswer === id ? "" : data.correctAnswer,
      });
    }
  };

  // SELECT CORRECT ANSWER
  const handleSelectAnswer = (id) => {
    if (isMultiple) {
      const updatedAnswers = selectedAnswers.includes(id)
        ? selectedAnswers.filter((answerId) => answerId !== id)
        : [...selectedAnswers, id];

      onChange({
        correctAnswers: updatedAnswers,
      });
    } else {
      onChange({
        correctAnswer: id,
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* INSTRUCTIONS */}
      <div className="rounded-xl bg-slate-50 p-4">
        <p className="text-sm font-medium text-slate-700">Answer Options</p>

        <p className="mt-1 text-xs text-slate-500">
          {isMultiple ? "Select at least two correct answers." : "Select one correct answer."}
        </p>
      </div>

      {/* OPTION LIST */}
      <div className="space-y-3">
        {options.map((option, index) => {
          const isCorrect = selectedAnswers.includes(option.id);

          return (
            <div
              key={option.id}
              className={`flex items-center gap-3 rounded-xl border p-3 transition-colors ${
                isCorrect ? "border-green-400 bg-green-50" : "border-slate-200 bg-white"
              }`}
            >
              {/* CORRECT ANSWER SELECTOR */}
              <input
                type={isMultiple ? "checkbox" : "radio"}
                name={isMultiple ? `answer-${option.id}` : "correctAnswer"}
                checked={isCorrect}
                onChange={() => handleSelectAnswer(option.id)}
                aria-label={`Mark option ${index + 1} as correct`}
                className="size-5 shrink-0 cursor-pointer accent-green-600"
              />

              {/* OPTION LETTER */}
              <span className="text-sm font-semibold text-slate-500">
                {String.fromCharCode(65 + index)}.
              </span>

              {/* OPTION TEXT */}
              <input
                type="text"
                required
                maxLength={500}
                value={option.text}
                onChange={(e) => handleOptionChange(option.id, e.target.value)}
                aria-label={`Option ${index + 1}`}
                placeholder={`Enter option ${index + 1}`}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
              />

              {/* REMOVE OPTION */}
              <button
                type="button"
                disabled={options.length <= 2}
                onClick={() => handleRemoveOption(option.id)}
                aria-label={`Remove option ${index + 1}`}
                className="shrink-0 rounded-lg p-2 text-red-500 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Trash2 size={17} />
              </button>
            </div>
          );
        })}
      </div>

      {/* ADD OPTION */}
      <button
        type="button"
        disabled={options.length >= 10}
        onClick={handleAddOption}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-600 hover:bg-indigo-100 disabled:opacity-40"
      >
        <Plus size={18} />
        Add Option ({options.length}/10)
      </button>

      {/* SELECTED ANSWERS SUMMARY */}
      <div className="flex items-start gap-3 rounded-xl bg-green-50 p-4 text-green-700">
        <CheckCircle2 size={19} className="mt-0.5 shrink-0" />

        <div className="min-w-0">
          <p className="text-sm font-semibold">Correct {isMultiple ? "Answers" : "Answer"}</p>

          <p className="mt-1 break-words text-sm">
            {options
              .filter((option) => selectedAnswers.includes(option.id))
              .map((option) => option.text.trim() || "Empty option")
              .join(", ") || "No answer selected"}
          </p>

          <p className="mt-2 text-xs">{selectedAnswers.length} selected</p>
        </div>
      </div>
    </div>
  );
};

export default ChoiceFields;
