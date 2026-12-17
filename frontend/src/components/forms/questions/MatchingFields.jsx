import { Plus, Trash2, Shuffle, ArrowRight } from "lucide-react";

import { createOption } from "../../../constants/questionDefaults";

// SHUFFLE WITHOUT MUTATING ORIGINAL ARRAY
const shuffleOptions = (options) => {
  const shuffled = [...options];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
};

const MatchingFields = ({ data, onChange }) => {
  const leftOptions = data.leftOptions || [];
  const rightOptions = data.rightOptions || [];
  const correctPairs = data.correctPairs || [];

  const inputClass =
    "min-w-0 w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-indigo-500";

  // UPDATE WORD
  const updateWord = (side, id, text) => {
    const options = side === "left" ? leftOptions : rightOptions;

    const updated = options.map((option) => (option.id === id ? { ...option, text } : option));

    onChange({
      [side === "left" ? "leftOptions" : "rightOptions"]: updated,
    });
  };

  // ADD MATCHING ROW
  const addPair = () => {
    if (leftOptions.length >= 10) return;

    const left = createOption();
    const right = createOption();

    onChange({
      leftOptions: [...leftOptions, left],
      rightOptions: [...rightOptions, right],

      correctPairs: [
        ...correctPairs,
        {
          leftId: left.id,
          rightId: right.id,
        },
      ],
    });
  };

  // REMOVE MATCHING ROW
  const removePair = (leftId) => {
    if (leftOptions.length <= 2) return;

    const existingPair = correctPairs.find((pair) => pair.leftId === leftId);

    const rightId =
      existingPair?.rightId ||
      rightOptions.find((option) => !correctPairs.some((pair) => pair.rightId === option.id))?.id;

    if (!rightId) return;

    onChange({
      leftOptions: leftOptions.filter((option) => option.id !== leftId),

      rightOptions: rightOptions.filter((option) => option.id !== rightId),

      correctPairs: correctPairs.filter(
        (pair) => pair.leftId !== leftId && pair.rightId !== rightId,
      ),
    });
  };

  // SELECT CORRECT MATCH
  const selectMatch = (leftId, rightId) => {
    const updatedPairs = correctPairs.filter(
      (pair) => pair.leftId !== leftId && pair.rightId !== rightId,
    );

    if (rightId) {
      updatedPairs.push({
        leftId,
        rightId,
      });
    }

    onChange({
      correctPairs: updatedPairs,
    });
  };

  return (
    <div className="space-y-6">
      {/* MATCHING WORDS */}
      <section className="space-y-4">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">Matching Words</h4>

          <p className="mt-1 text-xs text-slate-500">
            Enter words in both columns, then configure their correct matches below.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* LEFT COLUMN */}
          <div className="min-w-0 space-y-3">
            <h5 className="text-sm font-medium text-indigo-600">Column A</h5>

            {leftOptions.map((option, index) => (
              <div key={option.id} className="flex items-center gap-1">
                <input
                  type="text"
                  required
                  maxLength={500}
                  value={option.text}
                  onChange={(e) => updateWord("left", option.id, e.target.value)}
                  aria-label={`Column A word ${index + 1}`}
                  placeholder={`Word ${index + 1}`}
                  className={inputClass}
                />

                <button
                  type="button"
                  disabled={leftOptions.length <= 2}
                  onClick={() => removePair(option.id)}
                  aria-label={`Remove pair ${index + 1}`}
                  className="shrink-0 rounded-lg p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-30"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          {/* RIGHT COLUMN */}
          <div className="min-w-0 space-y-3">
            <h5 className="text-sm font-medium text-green-600">Column B</h5>

            {rightOptions.map((option, index) => (
              <input
                key={option.id}
                type="text"
                required
                maxLength={500}
                value={option.text}
                onChange={(e) => updateWord("right", option.id, e.target.value)}
                aria-label={`Column B word ${index + 1}`}
                placeholder={`Match ${index + 1}`}
                className={inputClass}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={leftOptions.length >= 10}
          onClick={addPair}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-600 disabled:opacity-40"
        >
          <Plus size={17} />
          Add Pair ({leftOptions.length}/10)
        </button>
      </section>

      {/* CORRECT MATCHING CONFIGURATION */}
      <section className="space-y-3">
        <h4 className="text-sm font-semibold text-slate-900">Configure Correct Matches</h4>

        {leftOptions.map((option, index) => {
          const selectedPair = correctPairs.find((pair) => pair.leftId === option.id);

          return (
            <div
              key={option.id}
              className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-3"
            >
              <div className="min-w-0 flex-1 break-words text-sm font-medium text-green-800">
                {option.text || `Word ${index + 1}`}
              </div>

              <ArrowRight size={18} className="shrink-0 text-green-600" />

              <select
                required
                value={selectedPair?.rightId || ""}
                onChange={(e) => selectMatch(option.id, e.target.value)}
                aria-label={`Correct match for word ${index + 1}`}
                className="min-w-0 flex-1 rounded-lg border border-green-200 bg-white px-3 py-2.5 text-sm outline-none"
              >
                <option value="">Select Match</option>

                {rightOptions.map((right, i) => {
                  const usedByAnother = correctPairs.some(
                    (pair) => pair.rightId === right.id && pair.leftId !== option.id,
                  );

                  return (
                    <option key={right.id} value={right.id} disabled={usedByAnother}>
                      {right.text || `Match ${i + 1}`}
                    </option>
                  );
                })}
              </select>
            </div>
          );
        })}

        <p className="text-xs text-slate-500">
          Configured matches: {correctPairs.length}/{leftOptions.length}
        </p>
      </section>

      {/* SHUFFLE RIGHT COLUMN */}
      <button
        type="button"
        onClick={() =>
          onChange({
            rightOptions: shuffleOptions(rightOptions),
          })
        }
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        <Shuffle size={17} />
        Shuffle Column B
      </button>

      {/* STUDENT PREVIEW */}
      <section className="rounded-2xl bg-slate-50 p-5">
        <h4 className="text-sm font-semibold text-slate-700">Student Layout Preview</h4>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div className="space-y-3">
            {leftOptions.map((option) => (
              <div
                key={option.id}
                className="break-words rounded-xl border border-indigo-200 bg-white p-3 text-center text-sm font-medium"
              >
                {option.text || "..."}
              </div>
            ))}
          </div>

          <div className="space-y-3">
            {rightOptions.map((option) => (
              <div
                key={option.id}
                className="break-words rounded-xl border border-green-200 bg-white p-3 text-center text-sm font-medium"
              >
                {option.text || "..."}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default MatchingFields;
