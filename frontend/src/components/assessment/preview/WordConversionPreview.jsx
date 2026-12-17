import { ArrowRight } from "lucide-react";

const WordConversionPreview = ({ question, response, onChange, disabled }) => {
  return (
    <div className="space-y-3">
      {question.words.map((word, index) => (
        <div
          key={word.id}
          className="flex items-center gap-3 rounded-xl border border-slate-200 p-4"
        >
          <span className="text-sm text-slate-400">{index + 1}.</span>

          <div className="min-w-0 flex-1 break-words font-semibold">{word.text}</div>

          <ArrowRight size={18} className="shrink-0 text-indigo-500" />

          <input
            disabled={disabled}
            maxLength={500}
            value={response?.[word.id] || ""}
            onChange={(e) =>
              onChange({
                ...(response || {}),
                [word.id]: e.target.value,
              })
            }
            aria-label={`Answer for ${word.text}`}
            placeholder="Your answer"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>
      ))}
    </div>
  );
};

export default WordConversionPreview;
