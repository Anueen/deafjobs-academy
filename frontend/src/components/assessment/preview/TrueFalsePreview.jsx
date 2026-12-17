import { CheckCircle2, XCircle } from "lucide-react";

const TrueFalsePreview = ({
  response,
  onChange,
  disabled,
}) => {
  return (
    <div className="grid grid-cols-2 gap-4">
      {[true, false].map((value) => {
        const Icon = value ? CheckCircle2 : XCircle;

        return (
          <button
            key={String(value)}
            type="button"
            disabled={disabled}
            aria-pressed={response === value}
            onClick={() => onChange(value)}
            className={`flex flex-col items-center gap-3 rounded-2xl border-2 p-6 font-semibold ${
              response === value
                ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            <Icon size={32} />

            {value ? "True" : "False"}
          </button>
        );
      })}
    </div>
  );
};

export default TrueFalsePreview;
