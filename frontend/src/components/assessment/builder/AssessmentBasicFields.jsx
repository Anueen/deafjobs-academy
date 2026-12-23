export default function AssessmentBasicFields({ form, levels, onChange }) {
  const inputClass =
    "w-full rounded-xl border border-slate-200 " +
    "bg-white px-4 py-3 text-sm outline-none " +
    "focus:border-indigo-500";

  const changeLevel = (levelId) => {
    onChange({
      levelId,
      questionIds: [],
      randomRules: [],
      totalMarks: 0,
      passingMarks: 0,
      audience: {
        type: form.audience.type,
        batchIds: [],
        studentIds: [],
      },
    });
  };

  const changeSubmissionMode = (submissionMode) => {
    onChange({
      submissionMode,
      questionMode: "fixed",
      questionIds: [],
      randomRules: [],
      totalMarks: 0,
      passingMarks: 0,
    });
  };

  return (
    <div className="space-y-5">
      <label className="block space-y-2">
        <span className="text-sm font-medium">Assessment Title *</span>

        <input
          required
          maxLength={150}
          value={form.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Enter assessment title"
          className={inputClass}
        />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium">Level *</span>

        <select
          required
          value={form.levelId}
          onChange={(e) => changeLevel(e.target.value)}
          className={inputClass}
        >
          <option value="">Select Level</option>

          {levels
            .filter((level) => level.active)
            .map((level) => (
              <option key={level.id} value={level.id}>
                {level.name} - {level.title}
              </option>
            ))}
        </select>
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium">Description</span>

        <textarea
          rows={3}
          maxLength={3000}
          value={form.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Brief assessment description"
          className={inputClass}
        />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium">Student Instructions</span>

        <textarea
          rows={5}
          maxLength={5000}
          value={form.instructions}
          onChange={(e) => onChange({ instructions: e.target.value })}
          placeholder="Explain what students need to do"
          className={inputClass}
        />
      </label>

      {form.type === "homework" && (
        <label className="block space-y-2">
          <span className="text-sm font-medium">Submission Method</span>

          <select
            value={form.submissionMode}
            onChange={(e) => changeSubmissionMode(e.target.value)}
            className={inputClass}
          >
            <option value="photo">Notebook Photo Upload</option>

            <option value="online">Online Questions</option>
          </select>
        </label>
      )}
    </div>
  );
}
