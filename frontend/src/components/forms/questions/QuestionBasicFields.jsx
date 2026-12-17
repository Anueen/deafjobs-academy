import { QUESTION_TYPES, QUESTION_DIFFICULTIES } from "../../../constants/questionTypes";

const QuestionBasicFields = ({ form, levels, topics, onChange, onTypeChange }) => {
  const activeLevels = levels.filter((level) => level.active);

  const availableTopics = topics.filter((topic) => topic.active && topic.levelId === form.levelId);

  const selectedType = QUESTION_TYPES.find((type) => type.value === form.type);

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  const labelClass = "block text-sm font-medium text-slate-700";

  return (
    <section className="space-y-5">
      <h3 className="font-semibold text-slate-900">Basic Information</h3>

      {/* LEVEL AND TOPIC */}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Level *
          <select
            required
            value={form.levelId}
            onChange={(e) =>
              onChange({
                levelId: e.target.value,
                topicId: "",
              })
            }
            className={inputClass}
          >
            <option value="">Select Level</option>

            {activeLevels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.name}
              </option>
            ))}
          </select>
        </label>

        <label className={labelClass}>
          Topic *
          <select
            required
            disabled={!form.levelId}
            value={form.topicId}
            onChange={(e) => onChange({ topicId: e.target.value })}
            className={inputClass}
          >
            <option value="">Select Topic</option>

            {availableTopics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* QUESTION TYPE */}
      <label className={labelClass}>
        Question Type *
        <select
          value={form.type}
          onChange={(e) => onTypeChange(e.target.value)}
          className={inputClass}
        >
          {QUESTION_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </label>

      {/* GRADING MODE */}
      <div className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-700">
        Grading Mode:{" "}
        <strong>
          {selectedType?.gradingMode === "automatic" ? "Automatic Marking" : "Manual Marking"}
        </strong>
      </div>

      {/* DIFFICULTY AND MARKS */}
      <div className="grid grid-cols-2 gap-4">
        <label className={labelClass}>
          Difficulty *
          <select
            value={form.difficulty}
            onChange={(e) => onChange({ difficulty: e.target.value })}
            className={inputClass}
          >
            {QUESTION_DIFFICULTIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className={labelClass}>
          Marks *
          <input
            type="number"
            required
            min={1}
            max={100}
            step={1}
            value={form.marks}
            onChange={(e) =>
              onChange({
                marks: e.target.value === "" ? "" : Number(e.target.value),
              })
            }
            className={inputClass}
          />
        </label>
      </div>

      {/* INSTRUCTION */}
      <label className={labelClass}>
        Instruction *
        <input
          type="text"
          required
          maxLength={300}
          value={form.instruction}
          onChange={(e) => onChange({ instruction: e.target.value })}
          placeholder="e.g. Match the following words"
          className={inputClass}
        />
        <span className="mt-1 block text-xs font-normal text-slate-500">
          Tell students what they need to do.
        </span>
      </label>

      {/* QUESTION */}
      <label className={labelClass}>
        Question
        <textarea
          rows={3}
          maxLength={5000}
          value={form.question}
          onChange={(e) => onChange({ question: e.target.value })}
          placeholder="Enter a word, sentence or question"
          required={["true_false", "short_answer", "sentence_correction", "paragraph"].includes(
            form.type,
          )}
          className={inputClass}
        />
        <span className="mt-1 block text-xs font-normal text-slate-500">
          Optional for structured questions such as matching and alphabet activities.
        </span>
      </label>
    </section>
  );
};

export default QuestionBasicFields;
