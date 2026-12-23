import { Plus, Trash2, AlertCircle, Shuffle } from "lucide-react";

import {
  createRandomRule,
  calculateRandomMarks,
  calculateRandomQuestionCount,
  getRandomRuleAvailability,
  getRandomRuleKey,
} from "../../../utils/assessmentUtils";

export default function RandomQuestionSelector({
  questions = [],
  topics = [],
  rules = [],
  onChange,
}) {
  const totalMarks = calculateRandomMarks(rules);

  const totalQuestions = calculateRandomQuestionCount(rules);

  const updateRule = (index, field, value) => {
    onChange(
      rules.map((rule, currentIndex) =>
        currentIndex === index ? { ...rule, [field]: value } : rule,
      ),
    );
  };

  const removeRule = (index) => {
    onChange(rules.filter((_, currentIndex) => currentIndex !== index));
  };

  const addRule = () => {
    if (rules.length >= 50) return;

    onChange([...rules, createRandomRule()]);
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 " +
    "bg-white px-3 py-2.5 text-sm outline-none " +
    "focus:border-indigo-500";

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
        <div className="flex items-start gap-3">
          <Shuffle size={20} className="mt-1 shrink-0 text-indigo-600" />

          <div>
            <h3 className="font-semibold text-indigo-900">Random Question Selection</h3>

            <p className="mt-1 text-sm text-indigo-700">
              Configure the number of questions required from each topic, difficulty and marks
              group.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl bg-indigo-50 p-4">
          <p className="text-sm text-indigo-600">Total Questions</p>

          <p className="text-2xl font-bold text-indigo-700">{totalQuestions}</p>
        </div>

        <div className="rounded-xl bg-emerald-50 p-4">
          <p className="text-sm text-emerald-600">Total Marks</p>

          <p className="text-2xl font-bold text-emerald-700">{totalMarks}</p>
        </div>
      </div>

      {rules.map((rule, index) => {
        const available = getRandomRuleAvailability(rule, questions);

        const duplicate = rules.some(
          (other, otherIndex) =>
            otherIndex !== index && getRandomRuleKey(other) === getRandomRuleKey(rule),
        );

        const insufficient = Boolean(rule.topicId) && Number(rule.count) > available;

        return (
          <section key={index} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold">Rule {index + 1}</h3>

              <button
                type="button"
                aria-label={`Remove rule ${index + 1}`}
                onClick={() => removeRule(index)}
                className="rounded-lg p-2 text-red-500 hover:bg-red-50"
              >
                <Trash2 size={17} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-2">
                <span className="text-sm font-medium">Topic</span>

                <select
                  value={rule.topicId}
                  onChange={(event) => updateRule(index, "topicId", event.target.value)}
                  className={inputClass}
                >
                  <option value="">Select Topic</option>

                  {topics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-2">
                <span className="text-sm font-medium">Difficulty</span>

                <select
                  value={rule.difficulty}
                  onChange={(event) => updateRule(index, "difficulty", event.target.value)}
                  className={inputClass}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </label>

              <label className="space-y-2">
                <span className="text-sm font-medium">Number of Questions</span>

                <input
                  type="number"
                  min="1"
                  max="100"
                  step="1"
                  value={rule.count}
                  onChange={(event) => updateRule(index, "count", Number(event.target.value))}
                  className={inputClass}
                />
              </label>

              <label className="space-y-2">
                <span className="text-sm font-medium">Marks per Question</span>

                <input
                  type="number"
                  min="1"
                  max="100"
                  step="1"
                  value={rule.marksPerQuestion}
                  onChange={(event) =>
                    updateRule(index, "marksPerQuestion", Number(event.target.value))
                  }
                  className={inputClass}
                />
              </label>
            </div>

            <div className="mt-4 flex flex-wrap justify-between gap-2 rounded-xl bg-slate-50 p-3 text-sm">
              <span>
                Available: <strong>{available}</strong>
              </span>

              <span>
                Subtotal: <strong>{rule.count * rule.marksPerQuestion}</strong> marks
              </span>
            </div>

            {insufficient && (
              <div className="mt-3 flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={17} className="shrink-0" />
                Insufficient questions in the Question Bank.
              </div>
            )}

            {duplicate && (
              <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                Duplicate rule. Combine the question counts into one rule.
              </div>
            )}
          </section>
        );
      })}

      <button
        type="button"
        onClick={addRule}
        disabled={rules.length >= 50}
        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-indigo-200 p-4 font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-40"
      >
        <Plus size={19} />
        Add Random Question Rule
      </button>

      {totalQuestions > 200 && (
        <p className="text-sm text-red-600">Maximum 200 questions per assessment.</p>
      )}

      {totalMarks > 1000 && (
        <p className="text-sm text-red-600">Maximum 1000 marks per assessment.</p>
      )}
    </div>
  );
}
