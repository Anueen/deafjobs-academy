import { Eye, Pencil, Zap, FileText, Copy, Power, LoaderCircle } from "lucide-react";

import { QUESTION_TYPES, QUESTION_DIFFICULTIES } from "../../constants/questionTypes";

const QuestionCard = ({
  question,
  levelName,
  topicName,
  onPreview,
  onEdit,
  onDuplicate,
  onToggleStatus,
  processing = false,
}) => {
  const questionType = QUESTION_TYPES.find((item) => item.value === question.type);

  const difficulty = QUESTION_DIFFICULTIES.find((item) => item.value === question.difficulty);

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md">
      {/* TYPE AND STATUS */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600">
          {questionType?.label || question.type}
        </span>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            question.active ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"
          }`}
        >
          {question.active ? "Active" : "Inactive"}
        </span>
      </div>

      {/* QUESTION CONTENT */}
      <h2 className="mt-4 break-words font-semibold text-slate-900">{question.instruction}</h2>

      {question.question && (
        <p className="mt-2 line-clamp-3 break-words text-sm text-slate-600">{question.question}</p>
      )}

      <p className="mt-2 text-xs text-slate-500">
        {levelName} · {topicName}
      </p>

      {/* IMAGE PREVIEW */}
      {question.imageUrl && (
        <img
          src={question.imageUrl}
          alt="Question illustration"
          loading="lazy"
          referrerPolicy="no-referrer"
          className="mt-4 h-36 w-full rounded-xl bg-slate-50 object-contain"
        />
      )}

      {/* FILL BLANK PREVIEW */}
      {question.type === "fill_blank" && (
        <div className="mt-4 flex flex-wrap gap-2">
          {question.sequence?.slice(0, 12).map((item, index) => (
            <span
              key={index}
              className={`min-w-10 break-all rounded-lg px-3 py-2 text-center text-sm font-semibold ${
                item === null ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-700"
              }`}
            >
              {item ?? "?"}
            </span>
          ))}
        </div>
      )}

      {/* CHOICE OPTIONS */}
      {["mcq", "multiple_select", "picture_identification"].includes(question.type) && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {question.options?.slice(0, 4).map((option) => (
            <div
              key={option.id}
              className="break-words rounded-lg border border-slate-200 p-2.5 text-center text-sm text-slate-700"
            >
              {option.text}
            </div>
          ))}
        </div>
      )}

      {/* MATCHING PREVIEW */}
      {question.type === "matching" && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="space-y-2">
            {question.leftOptions?.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="break-words rounded-lg bg-indigo-50 p-2 text-center text-sm text-indigo-700"
              >
                {item.text}
              </div>
            ))}
          </div>

          <div className="space-y-2">
            {question.rightOptions?.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="break-words rounded-lg bg-green-50 p-2 text-center text-sm text-green-700"
              >
                {item.text}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WORD CONVERSION AND ORDERING */}
      {["word_conversion", "word_ordering"].includes(question.type) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {question.words?.slice(0, 6).map((word) => (
            <span key={word.id} className="break-all rounded-lg bg-slate-100 px-3 py-2 text-sm">
              {word.text}
            </span>
          ))}
        </div>
      )}

      {/* TRUE OR FALSE */}
      {question.type === "true_false" && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <span className="rounded-lg bg-green-50 p-2 text-center text-sm text-green-700">
            True
          </span>

          <span className="rounded-lg bg-red-50 p-2 text-center text-sm text-red-700">False</span>
        </div>
      )}

      {/* WRITTEN ANSWER PREVIEW */}
      {question.gradingMode === "manual" && (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-400">
          Student written answer...
        </div>
      )}

      <div className="flex-1" />

      {/* QUESTION INFORMATION */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            difficulty?.color || "bg-slate-100 text-slate-600"
          }`}
        >
          {difficulty?.label || question.difficulty}
        </span>

        <span className="text-xs text-slate-500">
          {question.marks} {question.marks === 1 ? "Mark" : "Marks"}
        </span>

        <span className="flex items-center gap-1 text-xs text-slate-500">
          {question.gradingMode === "automatic" ? <Zap size={14} /> : <FileText size={14} />}

          {question.gradingMode === "automatic" ? "Automatic" : "Manual"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-4">
        {/* PREVIEW */}
        <button
          type="button"
          disabled={processing}
          onClick={() => onPreview(question)}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <Eye size={16} />
          Preview
        </button>

        {/* EDIT */}
        <button
          type="button"
          disabled={processing}
          onClick={() => onEdit(question)}
          className="flex items-center justify-center gap-2 rounded-lg bg-indigo-50 px-3 py-2.5 text-sm font-medium text-indigo-600 hover:bg-indigo-100 disabled:opacity-40"
        >
          <Pencil size={16} />
          Edit
        </button>

        {/* DUPLICATE */}
        <button
          type="button"
          disabled={processing}
          onClick={() => onDuplicate(question)}
          className="flex items-center justify-center gap-2 rounded-lg bg-purple-50 px-3 py-2.5 text-sm font-medium text-purple-600 hover:bg-purple-100 disabled:opacity-40"
        >
          <Copy size={16} />
          Duplicate
        </button>

        {/* ENABLE / DISABLE */}
        <button
          type="button"
          disabled={processing}
          onClick={() => onToggleStatus(question)}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium disabled:opacity-40 ${
            question.active
              ? "bg-red-50 text-red-600 hover:bg-red-100"
              : "bg-green-50 text-green-600 hover:bg-green-100"
          }`}
        >
          <Power size={16} />

          {question.active ? "Disable" : "Enable"}
        </button>
      </div>
    </article>
  );
};

export default QuestionCard;
