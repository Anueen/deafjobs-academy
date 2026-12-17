import { CheckCircle2, Circle } from "lucide-react";

const ChoicePreview = ({ question, response, onChange, disabled }) => {
  const multiple = question.type === "multiple_select";

  const selected = multiple ? response || [] : response ? [response] : [];

  const selectOption = (id) => {
    if (multiple) {
      onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
    } else {
      onChange(id);
    }
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {question.options.map((option, index) => {
        const active = selected.includes(option.id);

        return (
          <button
            key={option.id}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => selectOption(option.id)}
            className={`flex min-h-20 items-center gap-3 rounded-xl border-2 p-4 text-left transition-colors ${
              active
                ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white hover:border-indigo-300"
            }`}
          >
            {active ? (
              <CheckCircle2 size={22} className="shrink-0" />
            ) : (
              <Circle size={22} className="shrink-0 text-slate-400" />
            )}

            <span className="font-semibold">{String.fromCharCode(65 + index)}.</span>

            <span className="min-w-0 break-words">{option.text}</span>
          </button>
        );
      })}
    </div>
  );
};

export default ChoicePreview;
