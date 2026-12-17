import { CheckCircle2, XCircle } from "lucide-react";

const TrueFalseFields = ({ data, onChange }) => {
  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-slate-700">Select Correct Answer</h4>

        <p className="mt-1 text-xs text-slate-500">
          Enter the statement in the Question field above.
        </p>
      </div>

      <div
        role="group"
        aria-label="Correct true or false answer"
        className="grid grid-cols-2 gap-4"
      >
        {/* TRUE */}
        <button
          type="button"
          aria-pressed={data.correctAnswer === true}
          onClick={() => onChange({ correctAnswer: true })}
          className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 p-6 transition-colors ${
            data.correctAnswer === true
              ? "border-green-500 bg-green-50 text-green-700"
              : "border-slate-200 bg-white text-slate-500 hover:bg-green-50"
          }`}
        >
          <CheckCircle2 size={32} />

          <span className="font-semibold">True</span>

          {data.correctAnswer === true && (
            <span className="rounded-full bg-green-100 px-3 py-1 text-xs">Correct Answer</span>
          )}
        </button>

        {/* FALSE */}
        <button
          type="button"
          aria-pressed={data.correctAnswer === false}
          onClick={() => onChange({ correctAnswer: false })}
          className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 p-6 transition-colors ${
            data.correctAnswer === false
              ? "border-red-500 bg-red-50 text-red-700"
              : "border-slate-200 bg-white text-slate-500 hover:bg-red-50"
          }`}
        >
          <XCircle size={32} />

          <span className="font-semibold">False</span>

          {data.correctAnswer === false && (
            <span className="rounded-full bg-red-100 px-3 py-1 text-xs">Correct Answer</span>
          )}
        </button>
      </div>
    </div>
  );
};

export default TrueFalseFields;
