import {
  ArrowRight,
  ArrowDown,
  CheckCircle2,
  Circle,
  RotateCcw,
  PencilLine,
} from "lucide-react";

const WordConversionPreview = ({
  question,
  response,
  onChange,
  disabled,
}) => {
  const answers =
    response &&
    typeof response === "object" &&
    !Array.isArray(response)
      ? response
      : {};

  const totalWords = question.words.length;

  const completedCount = question.words.filter(
    (word) =>
      typeof answers[word.id] === "string" &&
      answers[word.id].trim().length > 0,
  ).length;

  const progress = totalWords
    ? (completedCount / totalWords) * 100
    : 0;

  const updateAnswer = (id, value) => {
    if (disabled) return;

    onChange({
      ...answers,
      [id]: value,
    });
  };

  const clearAnswers = () => {
    if (disabled) return;

    onChange({});
  };

  return (
    <div className="space-y-5">
      {/* PROGRESS */}

      <div className="rounded-2xl bg-indigo-50 p-4">
        <div className="flex items-center justify-between gap-3 text-sm font-semibold text-indigo-700">
          <span className="flex items-center gap-2">
            <PencilLine size={19} />

            Your Progress
          </span>

          <span>
            {completedCount}/{totalWords} completed
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Words completed"
          aria-valuemin={0}
          aria-valuemax={totalWords || 1}
          aria-valuenow={completedCount}
          className="mt-3 h-2 overflow-hidden rounded-full bg-indigo-100"
        >
          <div
            className="h-full rounded-full bg-indigo-600 transition-all motion-reduce:transition-none"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>
      </div>

      {/* WORD CONVERSION */}

      <div className="space-y-3">
        {question.words.map((word, index) => {
          const value = answers[word.id] || "";

          const completed =
            value.trim().length > 0;

          return (
            <div
              key={word.id}
              className={`rounded-2xl border-2 p-4 transition-colors sm:p-5 ${
                completed
                  ? "border-indigo-200 bg-indigo-50/40"
                  : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">

                {/* GIVEN WORD */}

                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 font-bold text-indigo-700">
                    {index + 1}
                  </span>

                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">
                      Given word
                    </p>

                    <p className="mt-1 break-words text-xl font-bold text-slate-900">
                      {word.text}
                    </p>
                  </div>
                </div>

                {/* DIRECTION */}

                <div className="flex justify-center text-indigo-500">
                  <ArrowRight
                    size={24}
                    className="hidden sm:block"
                  />

                  <ArrowDown
                    size={22}
                    className="sm:hidden"
                  />
                </div>

                {/* ANSWER INPUT */}

                <div className="min-w-0 flex-1">
                  <label
                    htmlFor={`conversion-${word.id}`}
                    className="mb-2 block text-xs font-semibold text-indigo-700"
                  >
                    Your answer
                  </label>

                  <div className="relative">
                    <input
                      id={`conversion-${word.id}`}
                      type="text"
                      disabled={disabled}
                      maxLength={500}
                      autoComplete="off"
                      value={value}
                      onChange={(event) =>
                        updateAnswer(
                          word.id,
                          event.target.value,
                        )
                      }
                      aria-label={`Answer for ${word.text}`}
                      placeholder="Type here..."
                      className="min-h-14 w-full rounded-xl border-2 border-indigo-200 bg-white py-3 pr-11 pl-4 text-base font-semibold text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed"
                    />

                    {completed ? (
                      <CheckCircle2
                        size={22}
                        aria-hidden="true"
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-indigo-600"
                      />
                    ) : (
                      <Circle
                        size={22}
                        aria-hidden="true"
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-300"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* CLEAR ANSWERS */}

      <div className="flex justify-center">
        <button
          type="button"
          disabled={
            disabled ||
            !Object.values(answers).some(Boolean)
          }
          onClick={clearAnswers}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
        >
          <RotateCcw size={17} />

          Clear Answers
        </button>
      </div>
    </div>
  );
};

export default WordConversionPreview;
