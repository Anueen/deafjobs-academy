export default function ManualGradeForm({
  maxMarks,
  value,
  feedback,
  onMarksChange,
  onFeedbackChange,
  disabled = false,
}) {
  return (
    <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4">

      <h4 className="text-sm font-bold text-indigo-800">
        Teacher Evaluation
      </h4>

      <div>
        <label className="block text-sm font-medium text-slate-700">
          Awarded Marks
        </label>

        <div className="mt-2 flex items-center gap-3">

          <input
            type="number"
            min="0"
            max={maxMarks}
            step="0.01"
            value={value ?? ""}
            disabled={disabled}
            onChange={(event) =>
              onMarksChange(event.target.value)
            }
            placeholder="Enter marks"
            className="w-full rounded-lg border border-slate-200 bg-white p-3 outline-none focus:border-indigo-500"
          />

          <span className="shrink-0 font-bold text-slate-600">
            / {maxMarks}
          </span>
        </div>
      </div>

      {onFeedbackChange && (
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Feedback
          </label>

          <textarea
            rows={3}
            maxLength={2000}
            value={feedback ?? ""}
            disabled={disabled}
            onChange={(event) =>
              onFeedbackChange(event.target.value)
            }
            placeholder="Write feedback for the student..."
            className="mt-2 w-full resize-y rounded-lg border border-slate-200 bg-white p-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>
      )}
    </div>
  );
}
