import { Eye, Pencil, Copy, Power, Zap, FileText, Image } from "lucide-react";

import { QUESTION_TYPES, QUESTION_DIFFICULTIES } from "../../constants/questionTypes";

/* QUESTION TYPE */

function TypeBadge({ type }) {
  const config = QUESTION_TYPES.find((item) => item.value === type);

  return (
    <span className="inline-flex rounded-md bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700">
      {config?.label || type}
    </span>
  );
}

/* DIFFICULTY */

function DifficultyBadge({ difficulty }) {
  const config = QUESTION_DIFFICULTIES.find((item) => item.value === difficulty);

  return (
    <span
      className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${
        config?.color || "bg-slate-100 text-slate-600"
      }`}
    >
      {config?.label || difficulty || "—"}
    </span>
  );
}

/* QUESTION STATUS */

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium ${
        active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
      }`}
    >
      <span className={`size-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />

      {active ? "Active" : "Inactive"}
    </span>
  );
}

/* GRADING MODE */

function GradingBadge({ mode }) {
  const automatic = mode === "automatic";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${
        automatic ? "text-violet-600" : "text-slate-500"
      }`}
    >
      {automatic ? <Zap size={14} /> : <FileText size={14} />}

      {automatic ? "Automatic" : "Manual"}
    </span>
  );
}

/* ACTION BUTTON */

function ActionButton({ icon: Icon, label, onClick, disabled, color = "" }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex size-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${color}`}
    >
      <Icon size={15} />
    </button>
  );
}

/* SHARED ACTIONS */

function QuestionActions({
  question,
  onPreview,
  onEdit,
  onDuplicate,
  onToggleStatus,
  processing = false,
}) {
  return (
    <div className="flex items-center justify-end gap-1.5">
      <ActionButton
        icon={Eye}
        label="Preview question"
        disabled={processing}
        onClick={() => onPreview(question)}
        color="text-slate-500 hover:bg-slate-100"
      />

      <ActionButton
        icon={Pencil}
        label="Edit question"
        disabled={processing}
        onClick={() => onEdit(question)}
        color="text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50"
      />

      <ActionButton
        icon={Copy}
        label="Duplicate question"
        disabled={processing}
        onClick={() => onDuplicate(question)}
        color="text-violet-600 hover:border-violet-200 hover:bg-violet-50"
      />

      <ActionButton
        icon={Power}
        label={question.active ? "Disable question" : "Enable question"}
        disabled={processing}
        onClick={() => onToggleStatus(question)}
        color={
          question.active
            ? "text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            : "text-emerald-600 hover:border-emerald-200 hover:bg-emerald-50"
        }
      />
    </div>
  );
}

/* QUESTION TEXT */

function QuestionContent({ question, levelName, topicName }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      {/* IMAGE INDICATOR */}

      {question.imageUrl && (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-500">
          <Image size={19} />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 break-words text-sm font-semibold leading-5 text-slate-800">
          {question.instruction || question.question || "Untitled Question"}
        </h3>

        {question.instruction && question.question && (
          <p className="mt-1 line-clamp-2 break-words text-xs leading-5 text-slate-500">
            {question.question}
          </p>
        )}

        <p className="mt-1.5 break-words text-xs text-slate-400">
          {levelName || "Unknown Level"}
          {" · "}
          {topicName || "Unknown Topic"}
        </p>
      </div>
    </div>
  );
}

/* DESKTOP TABLE ROW */

export function QuestionRow(props) {
  const { question, levelName, topicName } = props;

  return (
    <tr className="border-b border-slate-100 transition-colors last:border-b-0 hover:bg-slate-50/70">
      {/* QUESTION */}

      <td className="max-w-85 px-4 py-3">
        <QuestionContent question={question} levelName={levelName} topicName={topicName} />
      </td>

      {/* TYPE */}

      <td className="px-3 py-3">
        <TypeBadge type={question.type} />
      </td>

      {/* DIFFICULTY */}

      <td className="px-3 py-3">
        <DifficultyBadge difficulty={question.difficulty} />
      </td>

      {/* MARKS */}

      <td className="px-3 py-3 text-center">
        <span className="font-semibold tabular-nums text-slate-700">{question.marks ?? "—"}</span>
      </td>

      {/* GRADING */}

      <td className="px-3 py-3">
        <GradingBadge mode={question.gradingMode} />
      </td>

      {/* STATUS */}

      <td className="px-3 py-3">
        <StatusBadge active={question.active} />
      </td>

      {/* ACTIONS */}

      <td className="px-4 py-3">
        <QuestionActions {...props} />
      </td>
    </tr>
  );
}

/* MOBILE QUESTION CARD */

export default function QuestionCard(props) {
  const { question, levelName, topicName } = props;

  return (
    <article className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
      {/* TYPE AND STATUS */}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <TypeBadge type={question.type} />

        <StatusBadge active={question.active} />
      </div>

      {/* QUESTION CONTENT */}

      <QuestionContent question={question} levelName={levelName} topicName={topicName} />

      {/* QUESTION INFORMATION */}

      <div className="flex flex-wrap items-center gap-2.5">
        <DifficultyBadge difficulty={question.difficulty} />

        <span className="text-xs font-medium text-slate-600">
          {question.marks ?? "—"} {question.marks === 1 ? "Mark" : "Marks"}
        </span>

        <GradingBadge mode={question.gradingMode} />
      </div>

      {/* FOOTER */}

      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          disabled={props.processing}
          onClick={() => props.onPreview(question)}
          className="text-xs font-semibold text-indigo-600 hover:underline disabled:opacity-40"
        >
          View Question
        </button>

        <QuestionActions {...props} />
      </div>
    </article>
  );
}
