import { FileText, ClipboardCheck } from "lucide-react";

const WrittenAnswerFields = ({ type, data, onChange }) => {
  const isParagraph = type === "paragraph";

  const isCorrection = type === "sentence_correction";

  const maxLength = ["paragraph", "picture_description"].includes(type) ? 15000 : 5000;

  const placeholders = {
    short_answer: "Enter an example of the expected answer...",

    sentence_correction: "Enter the grammatically correct sentence...",

    paragraph: "Enter a sample paragraph for marking reference...",

    picture_description: "Enter a sample description of the picture...",
  };

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500";

  const updateNumber = (field, value) => {
    onChange({
      [field]: value === "" ? "" : Number(value),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-xl bg-purple-50 p-4 text-purple-700">
        <ClipboardCheck size={22} className="shrink-0" />

        <div>
          <p className="text-sm font-semibold">Manual Marking</p>

          <p className="mt-1 text-xs">
            The teacher will review the student's written answer and award marks.
          </p>
        </div>
      </div>

      {/* PARAGRAPH WORD LIMIT */}
      {isParagraph && (
        <div className="grid grid-cols-2 gap-4">
          <label className="text-sm font-medium text-slate-700">
            Minimum Words *
            <input
              type="number"
              required
              min={1}
              max={1000}
              step={1}
              value={data.minWords}
              onChange={(e) => updateNumber("minWords", e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="text-sm font-medium text-slate-700">
            Maximum Words *
            <input
              type="number"
              required
              min={1}
              max={2000}
              step={1}
              value={data.maxWords}
              onChange={(e) => updateNumber("maxWords", e.target.value)}
              className={inputClass}
            />
          </label>
        </div>
      )}

      {/* MODEL ANSWER */}
      <label className="block text-sm font-medium text-slate-700">
        {isCorrection ? "Correct Sentence *" : "Model Answer (Optional)"}

        <textarea
          required={isCorrection}
          rows={isParagraph ? 8 : 5}
          maxLength={maxLength}
          value={data.modelAnswer || ""}
          onChange={(e) =>
            onChange({
              modelAnswer: e.target.value,
            })
          }
          placeholder={placeholders[type]}
          className={`${inputClass} resize-y`}
        />

        <span className="mt-1 block text-right text-xs font-normal text-slate-400">
          {(data.modelAnswer || "").length}/{maxLength}
        </span>
      </label>

      <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
        <FileText size={17} className="shrink-0" />

        <p>
          Model answers are private teacher references. Students will not receive them during
          assessments.
        </p>
      </div>
    </div>
  );
};

export default WrittenAnswerFields;
