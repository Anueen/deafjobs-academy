import { useState } from "react";

const FillBlankPreview = ({
  question,
  response,
  onChange,
  disabled,
}) => {
  const [activeBlank, setActiveBlank] = useState(0);

  const answers = response || [];
  const options = question.options || [];

  const blankCount = question.sequence.filter(
    (item) => item === null,
  ).length;

  const updateAnswer = (index, value) => {
    const updated = Array.from(
      { length: blankCount },
      (_, i) => answers[i] || "",
    );

    updated[index] = value;

    onChange(updated);
  };

  const selectOption = (value) => {
    updateAnswer(activeBlank, value);

    setActiveBlank(
      (activeBlank + 1) % blankCount,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        {question.sequence.map((item, index) => {
          if (item !== null) {
            return (
              <span
                key={index}
                className="break-all rounded-xl bg-slate-100 px-4 py-3 text-lg font-semibold"
              >
                {item}
              </span>
            );
          }

          const blankIndex = question.sequence
            .slice(0, index)
            .filter((value) => value === null).length;

          if (options.length > 0) {
            return (
              <button
                key={index}
                type="button"
                disabled={disabled}
                aria-label={`Blank ${blankIndex + 1}`}
                aria-pressed={activeBlank === blankIndex}
                onClick={() => setActiveBlank(blankIndex)}
                className={`min-w-16 break-all rounded-xl border-2 px-4 py-3 font-semibold ${
                  activeBlank === blankIndex
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                    : "border-dashed border-slate-300"
                }`}
              >
                {answers[blankIndex] || "___"}
              </button>
            );
          }

          return (
            <input
              key={index}
              disabled={disabled}
              maxLength={500}
              value={answers[blankIndex] || ""}
              onChange={(e) =>
                updateAnswer(
                  blankIndex,
                  e.target.value,
                )
              }
              aria-label={`Blank ${blankIndex + 1}`}
              placeholder="___"
              className="w-32 rounded-xl border-2 border-indigo-200 px-3 py-3 text-center font-medium outline-none focus:border-indigo-500"
            />
          );
        })}
      </div>

      {options.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              disabled={disabled}
              onClick={() =>
                selectOption(option.text)
              }
              className="break-words rounded-xl bg-indigo-600 px-4 py-4 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {option.text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default FillBlankPreview;
