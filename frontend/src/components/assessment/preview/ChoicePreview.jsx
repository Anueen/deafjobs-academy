import {
  CheckCircle2,
  Circle,
  Triangle,
  Diamond,
  Square,
  CheckSquare,
} from "lucide-react";

const OPTION_STYLES = [
  {
    icon: Triangle,
    background: "bg-rose-50",
    text: "text-rose-800",
    border: "border-rose-200",
    active: "border-rose-600 ring-2 ring-rose-200",
    hover: "hover:bg-rose-100",
    symbol: "bg-rose-600 text-white",
  },
  {
    icon: Diamond,
    background: "bg-blue-50",
    text: "text-blue-800",
    border: "border-blue-200",
    active: "border-blue-600 ring-2 ring-blue-200",
    hover: "hover:bg-blue-100",
    symbol: "bg-blue-600 text-white",
  },
  {
    icon: Circle,
    background: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
    active: "border-amber-600 ring-2 ring-amber-200",
    hover: "hover:bg-amber-100",
    symbol: "bg-amber-600 text-white",
  },
  {
    icon: Square,
    background: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-200",
    active: "border-emerald-600 ring-2 ring-emerald-200",
    hover: "hover:bg-emerald-100",
    symbol: "bg-emerald-600 text-white",
  },
];

const ChoicePreview = ({
  question,
  response,
  onChange,
  disabled,
}) => {
  const multiple =
    question.type === "multiple_select";

  const selected = multiple
    ? Array.isArray(response)
      ? response
      : []
    : typeof response === "string"
      ? [response]
      : [];

  const selectOption = (id) => {
    if (disabled) return;

    if (multiple) {
      onChange(
        selected.includes(id)
          ? selected.filter((item) => item !== id)
          : [...selected, id],
      );
    } else {
      onChange(id);
    }
  };

  return (
    <div className="space-y-4">
      {multiple && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-700">
          <span>Choose all correct answers</span>

          <span className="shrink-0">
            {selected.length} selected
          </span>
        </div>
      )}

      <div
        role="group"
        aria-label="Answer options"
        className="grid gap-3 sm:grid-cols-2 sm:gap-4"
      >
        {question.options.map((option, index) => {
          const active = selected.includes(option.id);

          const style =
            OPTION_STYLES[index % OPTION_STYLES.length];

          const Shape = style.icon;

          return (
            <button
              key={option.id}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => selectOption(option.id)}
              className={`relative flex min-h-32 min-w-0
                flex-col gap-4 rounded-2xl border-2 p-4
                text-left transition-colors
                focus-visible:outline-2
                focus-visible:outline-offset-4
                focus-visible:outline-indigo-600
                disabled:cursor-not-allowed
                sm:min-h-40 sm:p-5
                ${style.background}
                ${style.text}
                ${
                  active
                    ? style.active
                    : style.border
                }
                ${disabled ? "" : style.hover}`}
            >
              <div className="flex w-full items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex size-9 items-center
                      justify-center rounded-xl
                      ${style.symbol}`}
                  >
                    <Shape size={19} strokeWidth={2.5} />
                  </span>

                  <span className="text-sm font-bold">
                    {String.fromCharCode(65 + index)}
                  </span>
                </div>

                {active ? (
                  multiple ? (
                    <CheckSquare size={25} />
                  ) : (
                    <CheckCircle2 size={25} />
                  )
                ) : multiple ? (
                  <Square size={24} />
                ) : (
                  <Circle size={24} />
                )}
              </div>

              <span className="w-full flex-1 whitespace-pre-wrap break-words text-center text-xl font-bold leading-relaxed sm:text-2xl">
                {option.text}
              </span>

              <span className="w-full text-center text-xs font-medium">
                {active ? "Selected" : "Tap to select"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ChoicePreview;
