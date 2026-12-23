import {
  Check,
  X,
  CheckCircle2,
  Circle,
} from "lucide-react";

const OPTIONS = [
  {
    value: true,
    label: "True",
    icon: Check,
    background: "bg-blue-50",
    text: "text-blue-800",
    border: "border-blue-200",
    active: "border-blue-600 ring-2 ring-blue-200",
    symbol: "bg-blue-600",
    hover: "hover:bg-blue-100",
  },
  {
    value: false,
    label: "False",
    icon: X,
    background: "bg-purple-50",
    text: "text-purple-800",
    border: "border-purple-200",
    active: "border-purple-600 ring-2 ring-purple-200",
    symbol: "bg-purple-600",
    hover: "hover:bg-purple-100",
  },
];

const TrueFalsePreview = ({
  response,
  onChange,
  disabled,
}) => {
  return (
    <div
      role="group"
      aria-label="True or False"
      className="grid grid-cols-2 gap-3 sm:gap-5"
    >
      {OPTIONS.map((option) => {
        const active = response === option.value;

        const Icon = option.icon;

        return (
          <button
            key={String(option.value)}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`flex min-h-44 flex-col
              items-center justify-center gap-4
              rounded-2xl border-2 p-4
              transition-colors
              focus-visible:outline-2
              focus-visible:outline-offset-4
              focus-visible:outline-indigo-600
              disabled:cursor-not-allowed
              sm:min-h-56 sm:p-6
              ${option.background}
              ${option.text}
              ${
                active
                  ? option.active
                  : option.border
              }
              ${disabled ? "" : option.hover}`}
          >
            <div className="flex w-full justify-end">
              {active ? (
                <CheckCircle2 size={23} />
              ) : (
                <Circle size={23} />
              )}
            </div>

            <div
              className={`flex size-16 items-center
                justify-center rounded-full
                text-white sm:size-20
                ${option.symbol}`}
            >
              <Icon size={38} strokeWidth={2.5} />
            </div>

            <span className="text-2xl font-bold">
              {option.label}
            </span>

            <span className="text-xs font-medium">
              {active ? "Selected" : "Tap to select"}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default TrueFalsePreview;
