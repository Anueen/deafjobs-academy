import { useState } from "react";
import { TextCursorInput, RotateCcw, CheckCircle2 } from "lucide-react";

const FillBlankPreview = ({ question, response, onChange, disabled = false }) => {
  const [activeBlank, setActiveBlank] = useState(0);

  const sequence = Array.isArray(question?.sequence) ? question.sequence : [];

  const options = Array.isArray(question?.options) ? question.options : [];

  const totalBlanks = sequence.filter((item) => item === null).length;

  const answers = Array.from({ length: totalBlanks }, (_, index) =>
    Array.isArray(response) && typeof response[index] === "string" ? response[index] : "",
  );

  const answeredCount = answers.filter((answer) => answer.trim() !== "").length;

  const currentBlank = Math.min(activeBlank, Math.max(0, totalBlanks - 1));

  const updateAnswer = (index, value) => {
    if (disabled) return;

    const updated = [...answers];

    updated[index] = value;

    onChange(updated);
  };

  const selectOption = (value) => {
    if (disabled || totalBlanks === 0) return;

    const updated = [...answers];

    updated[currentBlank] = value;

    onChange(updated);

    const nextBlank = updated.findIndex((answer, index) => index > currentBlank && !answer.trim());

    if (nextBlank !== -1) {
      setActiveBlank(nextBlank);
    } else {
      const firstEmpty = updated.findIndex((answer) => !answer.trim());

      if (firstEmpty !== -1) {
        setActiveBlank(firstEmpty);
      }
    }
  };

  const clearAnswers = () => {
    if (disabled) return;

    onChange(Array(totalBlanks).fill(""));
    setActiveBlank(0);
  };

  if (totalBlanks === 0) {
    return (
      <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
        This question is missing its blank fields. Please contact your teacher.
      </p>
    );
  }

  let blankIndex = 0;

  return (
    <div className="space-y-5">
      {/* INSTRUCTIONS */}

      {!disabled && (
        <div className="flex items-center justify-center gap-3 rounded-xl bg-indigo-50 p-4 text-sm font-semibold text-indigo-700">
          <TextCursorInput size={22} className="shrink-0" />

          {options.length > 0
            ? "Choose a blank, then select the correct word."
            : "Type the correct word in each blank."}
        </div>
      )}

      {/* SENTENCE */}

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-4 text-lg font-semibold leading-relaxed text-slate-800 sm:text-xl">
          {sequence.map((item, index) => {
            if (item !== null) {
              return <span key={index}>{item}</span>;
            }

            const answerIndex = blankIndex++;

            const active = currentBlank === answerIndex;

            return options.length > 0 ? (
              <button
                key={index}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                aria-label={`Blank ${answerIndex + 1}: ${answers[answerIndex] || "Empty"}`}
                onClick={() => setActiveBlank(answerIndex)}
                className={`min-h-12 min-w-28 rounded-xl border-2 border-dashed px-4 py-2 text-center font-bold transition
                  ${
                    active && !disabled
                      ? "border-indigo-600 bg-indigo-100 ring-2 ring-indigo-200"
                      : answers[answerIndex]
                        ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                        : "border-slate-300 bg-white text-slate-400"
                  }`}
              >
                {answers[answerIndex] || `Blank ${answerIndex + 1}`}
              </button>
            ) : (
              <input
                key={index}
                type="text"
                disabled={disabled}
                autoComplete="off"
                aria-label={`Blank ${answerIndex + 1}`}
                value={answers[answerIndex]}
                placeholder={`Blank ${answerIndex + 1}`}
                onFocus={() => setActiveBlank(answerIndex)}
                onChange={(event) => updateAnswer(answerIndex, event.target.value)}
                className="min-h-12 w-36 rounded-xl border-2 border-indigo-200 bg-white px-3 py-2 text-center font-bold text-indigo-700 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 disabled:bg-indigo-50 sm:w-44"
              />
            );
          })}
        </div>
      </div>

      {/* WORD OPTIONS */}

      {options.length > 0 && !disabled && (
        <div className="space-y-3">
          <p className="text-center text-sm font-semibold text-slate-600">
            Choose the correct word
          </p>

          <div className="flex flex-wrap justify-center gap-3">
            {options.map((option, index) => (
              <button
                key={index}
                type="button"
                onClick={() => selectOption(option)}
                className="min-h-12 rounded-xl border-2 border-indigo-200 bg-white px-5 py-3 text-base font-bold text-indigo-700 transition hover:border-indigo-600 hover:bg-indigo-50 active:scale-95"
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* PROGRESS */}

      <div className="rounded-xl bg-indigo-50 p-4">
        <div className="flex items-center justify-between gap-3 text-sm font-semibold text-indigo-700">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={19} />
            Blanks Filled
          </span>

          <span>
            {answeredCount}/{totalBlanks}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Blanks filled"
          aria-valuemin={0}
          aria-valuemax={totalBlanks}
          aria-valuenow={answeredCount}
          className="mt-3 h-2 overflow-hidden rounded-full bg-indigo-100"
        >
          <div
            className="h-full rounded-full bg-indigo-600 transition-all"
            style={{
              width: `${(answeredCount / totalBlanks) * 100}%`,
            }}
          />
        </div>
      </div>

      {/* CLEAR ANSWERS */}

      {!disabled && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={answeredCount === 0}
            onClick={clearAnswers}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
          >
            <RotateCcw size={17} />
            Clear Answers
          </button>
        </div>
      )}
    </div>
  );
};

export default FillBlankPreview;
