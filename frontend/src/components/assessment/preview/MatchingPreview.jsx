import { useState } from "react";
import { Link2 } from "lucide-react";

const colors = [
  "border-blue-500 bg-blue-50",
  "border-purple-500 bg-purple-50",
  "border-green-500 bg-green-50",
  "border-orange-500 bg-orange-50",
  "border-pink-500 bg-pink-50",
  "border-cyan-500 bg-cyan-50",
  "border-red-500 bg-red-50",
  "border-teal-500 bg-teal-50",
  "border-amber-500 bg-amber-50",
  "border-lime-500 bg-lime-50",
];

const MatchingPreview = ({
  question,
  response,
  onChange,
  disabled,
}) => {
  const [selectedLeft, setSelectedLeft] =
    useState(null);

  const pairs = response || {};

  const selectRight = (rightId) => {
    if (!selectedLeft) return;

    const updated = Object.fromEntries(
      Object.entries(pairs).filter(
        ([leftId, value]) =>
          leftId !== selectedLeft &&
          value !== rightId,
      ),
    );

    updated[selectedLeft] = rightId;

    onChange(updated);
    setSelectedLeft(null);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        Select a word in Column A, then its match
        in Column B.
      </p>

      <div className="grid grid-cols-2 gap-4">
        {/* COLUMN A */}
        <div className="min-w-0 space-y-3">
          <h4 className="text-center text-sm font-semibold">
            Column A
          </h4>

          {question.leftOptions.map((option, index) => (
            <button
              key={option.id}
              type="button"
              disabled={disabled}
              aria-pressed={selectedLeft === option.id}
              onClick={() =>
                setSelectedLeft(option.id)
              }
              className={`flex min-h-16 w-full items-center justify-between gap-2 rounded-xl border-2 p-3 text-left text-sm font-medium ${
                selectedLeft === option.id
                  ? "border-indigo-600 bg-indigo-100"
                  : pairs[option.id]
                    ? colors[index % colors.length]
                    : "border-slate-200 bg-white"
              }`}
            >
              <span className="min-w-0 break-words">
                {option.text}
              </span>

              {pairs[option.id] && (
                <Link2
                  size={17}
                  className="shrink-0"
                />
              )}
            </button>
          ))}
        </div>

        {/* COLUMN B */}
        <div className="min-w-0 space-y-3">
          <h4 className="text-center text-sm font-semibold">
            Column B
          </h4>

          {question.rightOptions.map((option) => {
            const matchedLeft = Object.keys(pairs).find(
              (id) => pairs[id] === option.id,
            );

            const index =
              question.leftOptions.findIndex(
                (item) => item.id === matchedLeft,
              );

            return (
              <button
                key={option.id}
                type="button"
                disabled={disabled || !selectedLeft}
                onClick={() =>
                  selectRight(option.id)
                }
                className={`flex min-h-16 w-full items-center justify-between gap-2 rounded-xl border-2 p-3 text-left text-sm font-medium ${
                  index >= 0
                    ? colors[index % colors.length]
                    : "border-slate-200 bg-white"
                }`}
              >
                <span className="min-w-0 break-words">
                  {option.text}
                </span>

                {index >= 0 && (
                  <Link2
                    size={17}
                    className="shrink-0"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-center text-sm text-slate-500">
        Matched: {Object.keys(pairs).length}/
        {question.leftOptions.length}
      </p>
    </div>
  );
};

export default MatchingPreview;
