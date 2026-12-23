import {
  X,
  ArrowDown,
  RotateCcw,
  MousePointerClick,
} from "lucide-react";

const WordOrderingPreview = ({
  question,
  response,
  onChange,
  disabled,
}) => {
  const selected = Array.isArray(response)
    ? response
    : [];

  const availableWords = question.words.filter(
    (word) => !selected.includes(word.id),
  );

  const addWord = (id) => {
    if (disabled || selected.includes(id)) return;

    onChange([...selected, id]);
  };

  const removeWord = (id) => {
    if (disabled) return;

    onChange(
      selected.filter((item) => item !== id),
    );
  };

  return (
    <div className="space-y-5">
      {/* AVAILABLE WORDS */}

      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <MousePointerClick
            size={20}
            className="text-indigo-600"
          />

          Step 1: Tap words in order
        </div>

        <div className="flex min-h-16 flex-wrap items-center justify-center gap-3">
          {availableWords.map((word) => (
            <button
              key={word.id}
              type="button"
              disabled={disabled}
              onClick={() => addWord(word.id)}
              className="min-h-12 max-w-full break-words rounded-xl border-2 border-indigo-200 bg-white px-5 py-3 text-lg font-bold text-indigo-800 shadow-sm transition-colors hover:border-indigo-500 hover:bg-indigo-50 disabled:cursor-not-allowed"
            >
              {word.text}
            </button>
          ))}

          {availableWords.length === 0 && (
            <p className="text-sm font-medium text-slate-500">
              All words selected.
            </p>
          )}
        </div>
      </section>

      <div className="flex justify-center">
        <div className="flex size-11 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
          <ArrowDown size={24} />
        </div>
      </div>

      {/* SELECTED WORD ORDER */}

      <section className="min-h-40 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50 p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h4 className="font-bold text-indigo-800">
            Your Answer
          </h4>

          <span className="text-xs font-semibold text-indigo-600">
            {selected.length}/{question.words.length} words
          </span>
        </div>

        <div className="flex flex-wrap gap-3">
          {selected.map((id, index) => {
            const word = question.words.find(
              (item) => item.id === id,
            );

            if (!word) return null;

            return (
              <button
                key={id}
                type="button"
                disabled={disabled}
                aria-label={`Remove ${word.text}, position ${index + 1}`}
                onClick={() => removeWord(id)}
                className="flex min-h-12 max-w-full items-center gap-3 rounded-xl border border-indigo-200 bg-white px-3 py-3 text-lg font-bold text-slate-800 shadow-sm hover:border-indigo-500 disabled:cursor-not-allowed"
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-indigo-100 text-xs font-bold text-indigo-700">
                  {index + 1}
                </span>

                <span className="min-w-0 break-words">
                  {word.text}
                </span>

                <X
                  size={18}
                  className="shrink-0 text-slate-400"
                />
              </button>
            );
          })}

          {selected.length === 0 && (
            <div className="flex min-h-20 w-full items-center justify-center text-center text-sm text-indigo-500">
              Your answer will appear here.
            </div>
          )}
        </div>

        {selected.length > 0 && (
          <p className="mt-4 text-xs text-indigo-600">
            Tap a selected word to remove it.
          </p>
        )}
      </section>

      <div className="flex justify-center">
        <button
          type="button"
          disabled={disabled || selected.length === 0}
          onClick={() => onChange([])}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
        >
          <RotateCcw size={17} />

          Start Again
        </button>
      </div>
    </div>
  );
};

export default WordOrderingPreview;
