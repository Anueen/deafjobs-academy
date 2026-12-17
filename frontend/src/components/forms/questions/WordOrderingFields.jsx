import { Plus, Trash2, ArrowUp, ArrowDown, Shuffle } from "lucide-react";

import { createOption } from "../../../constants/questionDefaults";

const WordOrderingFields = ({ data, onChange }) => {
  const words = data.words || [];

  const correctOrder = [
    ...(data.correctOrder || []).filter((id) => words.some((word) => word.id === id)),

    ...words.filter((word) => !(data.correctOrder || []).includes(word.id)).map((word) => word.id),
  ];

  const orderedWords = correctOrder
    .map((id) => words.find((word) => word.id === id))
    .filter(Boolean);

  const addWord = () => {
    if (words.length >= 30) return;

    const word = createOption();

    onChange({
      words: [...words, word],
      correctOrder: [...correctOrder, word.id],
    });
  };

  const removeWord = (id) => {
    if (words.length <= 2) return;

    onChange({
      words: words.filter((word) => word.id !== id),
      correctOrder: correctOrder.filter((wordId) => wordId !== id),
    });
  };

  const updateWord = (id, text) => {
    onChange({
      words: words.map((word) => (word.id === id ? { ...word, text } : word)),
      correctOrder,
    });
  };

  const moveWord = (index, direction) => {
    const target = index + direction;

    if (target < 0 || target >= correctOrder.length) {
      return;
    }

    const updated = [...correctOrder];

    [updated[index], updated[target]] = [updated[target], updated[index]];

    onChange({
      correctOrder: updated,
    });
  };

  const shuffleWords = () => {
    const shuffled = [...words];

    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    onChange({
      words: shuffled,
      correctOrder,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h4 className="font-semibold text-slate-900">Correct Word Order</h4>

        <p className="mt-1 text-xs text-slate-500">
          Enter words and arrange them in the correct order.
        </p>
      </div>

      <div className="space-y-3">
        {orderedWords.map((word, index) => (
          <div
            key={word.id}
            className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-3"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-sm font-semibold text-indigo-600">
              {index + 1}
            </span>

            <input
              required
              maxLength={500}
              value={word.text}
              onChange={(e) => updateWord(word.id, e.target.value)}
              aria-label={`Word ${index + 1}`}
              placeholder={`Word ${index + 1}`}
              className="min-w-24 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
            />

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => moveWord(index, -1)}
                aria-label="Move word up"
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              >
                <ArrowUp size={17} />
              </button>

              <button
                type="button"
                disabled={index === orderedWords.length - 1}
                onClick={() => moveWord(index, 1)}
                aria-label="Move word down"
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              >
                <ArrowDown size={17} />
              </button>

              <button
                type="button"
                disabled={words.length <= 2}
                onClick={() => removeWord(word.id)}
                aria-label="Remove word"
                className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-30"
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        disabled={words.length >= 30}
        onClick={addWord}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 p-3 text-sm font-medium text-indigo-600 disabled:opacity-40"
      >
        <Plus size={18} />
        Add Word ({words.length}/30)
      </button>

      <div className="rounded-xl bg-green-50 p-4">
        <h4 className="text-sm font-semibold text-green-700">Correct Answer</h4>

        <p className="mt-2 break-words text-green-800">
          {orderedWords.map((word) => word.text || "___").join(" ")}
        </p>
      </div>

      <section className="space-y-3 rounded-xl bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold">Student Word Order</h4>

          <button
            type="button"
            onClick={shuffleWords}
            className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-indigo-600"
          >
            <Shuffle size={16} />
            Shuffle
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {words.map((word) => (
            <span
              key={word.id}
              className="break-all rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium"
            >
              {word.text || "___"}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
};

export default WordOrderingFields;
