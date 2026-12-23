import { useMemo, useState } from "react";

import { Search, CheckCircle2, ListChecks, Trash2, ChevronUp, ChevronDown } from "lucide-react";

import { calculateFixedMarks } from "../../../utils/assessmentUtils";

const difficultyColors = {
  easy: "bg-emerald-100 text-emerald-700",
  medium: "bg-amber-100 text-amber-700",
  hard: "bg-red-100 text-red-700",
};

export default function FixedQuestionSelector({
  questions = [],
  topics = [],
  selectedIds = [],
  onChange,
}) {
  const [search, setSearch] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const questionMap = useMemo(
    () => new Map(questions.map((question) => [question.id, question])),
    [questions],
  );

  const topicMap = useMemo(() => new Map(topics.map((topic) => [topic.id, topic.title])), [topics]);

  const questionTypes = [...new Set(questions.map((question) => question.type))];

  const filteredQuestions = questions.filter((question) => {
    const searchText = [question.question, question.instruction].join(" ").toLowerCase();

    return (
      searchText.includes(search.trim().toLowerCase()) &&
      (!topicFilter || question.topicId === topicFilter) &&
      (!difficultyFilter || question.difficulty === difficultyFilter) &&
      (!typeFilter || question.type === typeFilter)
    );
  });

  const totalMarks = calculateFixedMarks(selectedIds, questions);

  const toggleQuestion = (id) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
      return;
    }

    if (selectedIds.length >= 200) return;

    onChange([...selectedIds, id]);
  };

  const moveQuestion = (index, direction) => {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= selectedIds.length) {
      return;
    }

    const updated = [...selectedIds];

    [updated[index], updated[nextIndex]] = [updated[nextIndex], updated[index]];

    onChange(updated);
  };

  const selectAllFiltered = () => {
    const updated = [
      ...new Set([...selectedIds, ...filteredQuestions.map((question) => question.id)]),
    ];

    onChange(updated.slice(0, 200));
  };

  const unavailableIds = selectedIds.filter((id) => !questionMap.has(id));

  const inputClass =
    "w-full rounded-xl border border-slate-200 " +
    "bg-white px-3 py-2.5 text-sm outline-none " +
    "focus:border-indigo-500";

  return (
    <div className="space-y-5">
      {/* SUMMARY */}

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl bg-indigo-50 p-4">
          <p className="text-sm text-indigo-600">Selected Questions</p>

          <p className="mt-1 text-2xl font-bold text-indigo-700">{selectedIds.length}</p>
        </div>

        <div className="rounded-xl bg-emerald-50 p-4">
          <p className="text-sm text-emerald-600">Total Marks</p>

          <p className="mt-1 text-2xl font-bold text-emerald-700">{totalMarks}</p>
        </div>
      </div>

      {unavailableIds.length > 0 && (
        <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          Some selected questions are unavailable. Remove them before saving.
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        {/* QUESTION BANK */}

        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-slate-900">Question Bank</h3>

          <div className="relative mt-4">
            <Search size={17} className="absolute left-3 top-3 text-slate-400" />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search questions..."
              className={`${inputClass} pl-9`}
            />
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <select
              value={topicFilter}
              onChange={(event) => setTopicFilter(event.target.value)}
              className={inputClass}
            >
              <option value="">All Topics</option>

              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.title}
                </option>
              ))}
            </select>

            <select
              value={difficultyFilter}
              onChange={(event) => setDifficultyFilter(event.target.value)}
              className={inputClass}
            >
              <option value="">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className={`${inputClass} sm:col-span-2`}
            >
              <option value="">All Question Types</option>

              {questionTypes.map((type) => (
                <option key={type} value={type}>
                  {type.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <div className="my-4 flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500">{filteredQuestions.length} questions</span>

            <button
              type="button"
              onClick={selectAllFiltered}
              disabled={selectedIds.length >= 200}
              className="text-sm font-medium text-indigo-600 disabled:opacity-40"
            >
              Select All
            </button>
          </div>

          <div className="max-h-[480px] space-y-2 overflow-y-auto">
            {filteredQuestions.map((question) => {
              const selected = selectedIds.includes(question.id);

              return (
                <button
                  type="button"
                  key={question.id}
                  onClick={() => toggleQuestion(question.id)}
                  aria-pressed={selected}
                  disabled={!selected && selectedIds.length >= 200}
                  className={`w-full rounded-xl border p-3 text-left transition disabled:opacity-50 ${
                    selected
                      ? "border-indigo-500 bg-indigo-50"
                      : "border-slate-200 hover:border-indigo-300"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        selected ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300"
                      }`}
                    >
                      {selected && <CheckCircle2 size={15} />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-800">{question.question}</p>

                      <p className="mt-1 text-xs text-slate-500">
                        {topicMap.get(question.topicId) ?? "Unknown Topic"}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-2">
                        <span
                          className={`rounded-md px-2 py-1 text-xs capitalize ${
                            difficultyColors[question.difficulty] ?? "bg-slate-100"
                          }`}
                        >
                          {question.difficulty}
                        </span>

                        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs">
                          {question.type.replaceAll("_", " ")}
                        </span>

                        <span className="rounded-md bg-indigo-100 px-2 py-1 text-xs text-indigo-700">
                          {question.marks} marks
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}

            {filteredQuestions.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-500">
                No matching questions found.
              </p>
            )}
          </div>
        </section>

        {/* SELECTED QUESTIONS */}

        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Selected Questions</h3>

            <button
              type="button"
              onClick={() => onChange([])}
              disabled={!selectedIds.length}
              className="text-sm text-red-600 disabled:opacity-40"
            >
              Clear All
            </button>
          </div>

          <p className="mt-2 text-xs text-slate-500">Arrange questions in the required order.</p>

          <div className="mt-4 max-h-[600px] space-y-2 overflow-y-auto">
            {selectedIds.map((id, index) => {
              const question = questionMap.get(id);

              return (
                <div
                  key={id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-sm font-bold text-indigo-700">
                    {index + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {question?.question ?? "Unavailable question"}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">{question?.marks ?? 0} marks</p>
                  </div>

                  <div className="flex flex-col">
                    <button
                      type="button"
                      aria-label="Move question up"
                      disabled={index === 0}
                      onClick={() => moveQuestion(index, -1)}
                      className="p-1 text-slate-500 disabled:opacity-25"
                    >
                      <ChevronUp size={17} />
                    </button>

                    <button
                      type="button"
                      aria-label="Move question down"
                      disabled={index === selectedIds.length - 1}
                      onClick={() => moveQuestion(index, 1)}
                      className="p-1 text-slate-500 disabled:opacity-25"
                    >
                      <ChevronDown size={17} />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label="Remove question"
                    onClick={() => toggleQuestion(id)}
                    className="p-2 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}

            {!selectedIds.length && (
              <div className="py-12 text-center text-slate-400">
                <ListChecks size={40} className="mx-auto mb-3" />

                <p className="text-sm">Select questions from the Question Bank.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
