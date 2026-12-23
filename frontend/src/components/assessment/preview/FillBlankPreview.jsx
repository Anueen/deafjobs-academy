import { useState } from "react";

import { Link2, ArrowRight, RotateCcw, MousePointerClick } from "lucide-react";

const PAIR_STYLES = [
  {
    card: "border-blue-400 bg-blue-50 text-blue-800",
    number: "bg-blue-600 text-white",
  },
  {
    card: "border-purple-400 bg-purple-50 text-purple-800",
    number: "bg-purple-600 text-white",
  },
  {
    card: "border-orange-400 bg-orange-50 text-orange-800",
    number: "bg-orange-600 text-white",
  },
  {
    card: "border-teal-400 bg-teal-50 text-teal-800",
    number: "bg-teal-600 text-white",
  },
  {
    card: "border-pink-400 bg-pink-50 text-pink-800",
    number: "bg-pink-600 text-white",
  },
];

const MatchingPreview = ({ question, response, onChange, disabled }) => {
  const [selectedLeft, setSelectedLeft] = useState(null);

  const pairs = response || {};

  const selectRight = (rightId) => {
    if (disabled || !selectedLeft) return;

    const updated = Object.fromEntries(
      Object.entries(pairs).filter(
        ([leftId, value]) => leftId !== selectedLeft && value !== rightId,
      ),
    );

    updated[selectedLeft] = rightId;

    onChange(updated);

    setSelectedLeft(null);
  };

  const clearMatches = () => {
    if (disabled) return;

    onChange({});

    setSelectedLeft(null);
  };

  const matchedCount = Object.keys(pairs).length;

  const totalPairs = question.leftOptions.length;

  return (
    <div className="space-y-5">
      {/* VISUAL INSTRUCTIONS */}

      <div className="flex items-center justify-center gap-3 rounded-xl bg-indigo-50 p-4 text-sm font-semibold text-indigo-700">
        {selectedLeft ? (
          <ArrowRight size={22} className="shrink-0" />
        ) : (
          <MousePointerClick size={22} className="shrink-0" />
        )}

        {selectedLeft
          ? "Step 2: Choose its match on the right."
          : "Step 1: Choose an item on the left."}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        {/* COLUMN A */}

        <div className="min-w-0 space-y-3">
          <h4 className="rounded-xl bg-slate-100 p-3 text-center text-sm font-bold text-slate-700">
            Column A
          </h4>

          {question.leftOptions.map((option, index) => {
            const active = selectedLeft === option.id;

            const matched = Boolean(pairs[option.id]);

            const style = PAIR_STYLES[index % PAIR_STYLES.length];

            return (
              <button
                key={option.id}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                aria-label={`${option.text}${matched ? `, matched pair ${index + 1}` : ", not matched"}`}
                onClick={() => setSelectedLeft(option.id)}
                className={`flex min-h-20 w-full
                    items-center justify-between
                    gap-2 rounded-xl border-2 p-3
                    text-left font-bold
                    disabled:cursor-not-allowed
                    sm:p-4
                    ${matched ? style.card : "border-slate-200 bg-white text-slate-800"}
                    ${active ? "ring-2 ring-indigo-600 ring-offset-2" : ""}`}
              >
                <span className="min-w-0 break-words text-base sm:text-lg">{option.text}</span>

                {matched && (
                  <span
                    className={`flex size-7 shrink-0
                        items-center justify-center
                        rounded-lg text-xs font-bold
                        ${style.number}`}
                  >
                    {index + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* COLUMN B */}

        <div className="min-w-0 space-y-3">
          <h4 className="rounded-xl bg-slate-100 p-3 text-center text-sm font-bold text-slate-700">
            Column B
          </h4>

          {question.rightOptions.map((option) => {
            const matchedLeft = Object.keys(pairs).find((id) => pairs[id] === option.id);

            const index = question.leftOptions.findIndex((item) => item.id === matchedLeft);

            const matched = index >= 0;

            const style = matched ? PAIR_STYLES[index % PAIR_STYLES.length] : null;

            return (
              <button
                key={option.id}
                type="button"
                disabled={disabled || !selectedLeft}
                aria-label={`${option.text}${matched ? `, matched pair ${index + 1}` : ", not matched"}`}
                onClick={() => selectRight(option.id)}
                className={`flex min-h-20 w-full
                  items-center justify-between
                  gap-2 rounded-xl border-2 p-3
                  text-left font-bold sm:p-4
                  ${matched ? style.card : "border-slate-200 bg-white text-slate-800"}
                  ${selectedLeft && !disabled ? "hover:border-indigo-500" : "cursor-default"}`}
              >
                <span className="min-w-0 break-words text-base sm:text-lg">{option.text}</span>

                {matched && (
                  <span
                    className={`flex size-7 shrink-0
                      items-center justify-center
                      rounded-lg text-xs font-bold
                      ${style.number}`}
                  >
                    {index + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* MATCHING PROGRESS */}

      <div className="rounded-xl bg-indigo-50 p-4">
        <div className="flex items-center justify-between gap-3 text-sm font-semibold text-indigo-700">
          <span className="flex items-center gap-2">
            <Link2 size={19} />
            Pairs Matched
          </span>

          <span>
            {matchedCount}/{totalPairs}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Pairs matched"
          aria-valuemin={0}
          aria-valuemax={totalPairs || 1}
          aria-valuenow={matchedCount}
          className="mt-3 h-2 overflow-hidden rounded-full bg-indigo-100"
        >
          <div
            className="h-full rounded-full bg-indigo-600"
            style={{
              width: `${totalPairs ? (matchedCount / totalPairs) * 100 : 0}%`,
            }}
          />
        </div>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          disabled={disabled || (matchedCount === 0 && !selectedLeft)}
          onClick={clearMatches}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
        >
          <RotateCcw size={17} />
          Clear Matches
        </button>
      </div>
    </div>
  );
};

export default MatchingPreview;
