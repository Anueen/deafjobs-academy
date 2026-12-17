import { X, ArrowDown } from "lucide-react";

const WordOrderingPreview = ({ question, response, onChange, disabled }) => {
  const selected = response || [];

  const availableWords = question.words.filter((word) => !selected.includes(word.id));

  return (
    <div className="space-y-5">
      {/* AVAILABLE WORDS */}
      <div className="flex flex-wrap gap-3">
        {availableWords.map((word) => (
          <button
            key={word.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange([...selected, word.id])}
            className="break-all rounded-xl bg-indigo-600 px-4 py-3 font-medium text-white hover:bg-indigo-700"
          >
            {word.text}
          </button>
        ))}
      </div>

      <div className="flex justify-center text-slate-400">
        <ArrowDown size={24} />
      </div>

      {/* SELECTED WORD ORDER */}
      <div className="min-h-24 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50 p-4">
        <p className="mb-3 text-xs font-semibold uppercase text-indigo-600">Your Answer</p>

        <div className="flex flex-wrap gap-2">
          {selected.map((id) => {
            const word = question.words.find((item) => item.id === id);

            if (!word) return null;

            return (
              <button
                key={id}
                type="button"
                disabled={disabled}
                onClick={() => onChange(selected.filter((item) => item !== id))}
                className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm font-medium"
              >
                <span className="break-all">{word.text}</span>

                <X size={15} className="shrink-0 text-slate-400" />
              </button>
            );
          })}

          {selected.length === 0 && (
            <p className="text-sm text-slate-400">Select words in the correct order.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default WordOrderingPreview;
