import { PencilLine, Info, AlignLeft, CheckCircle2, AlertCircle, BookOpen } from "lucide-react";

const WRITING_CONFIG = {
  short_answer: {
    label: "Write your answer",
    placeholder: "Type your answer here...",
    rows: 4,
    maxLength: 5000,
  },

  sentence_correction: {
    label: "Write the correct sentence",
    placeholder: "Type the corrected sentence here...",
    rows: 4,
    maxLength: 5000,
  },

  paragraph: {
    label: "Write your paragraph",
    placeholder: "Start writing your paragraph here...",
    rows: 9,
    maxLength: 15000,
  },

  picture_description: {
    label: "Describe the picture",
    placeholder: "Write what you can see in the picture...",
    rows: 9,
    maxLength: 15000,
  },
};

const WrittenAnswerPreview = ({ question, response, onChange, disabled }) => {
  const text = typeof response === "string" ? response : "";

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const isParagraph = question.type === "paragraph";

  const config = WRITING_CONFIG[question.type] || WRITING_CONFIG.short_answer;

  const minWords = Number(question.minWords) || 0;

  const maxWords = Number(question.maxWords) || 0;

  const belowMinimum = isParagraph && wordCount < minWords;

  const aboveMaximum = isParagraph && maxWords > 0 && wordCount > maxWords;

  const withinLimit = isParagraph && !belowMinimum && !aboveMaximum;

  const progress = maxWords ? Math.min(100, (wordCount / maxWords) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* PARAGRAPH INSTRUCTIONS */}

      {isParagraph && (
        <div className="flex items-start gap-3 rounded-2xl bg-indigo-50 p-4 text-indigo-700">
          <BookOpen size={24} className="shrink-0" />

          <div>
            <h4 className="font-bold">Writing Instructions</h4>

            <p className="mt-1 text-sm leading-relaxed">
              Write between {minWords} and {maxWords} words.
            </p>
          </div>
        </div>
      )}

      {/* WRITING AREA */}

      <div
        className={`overflow-hidden rounded-2xl border-2 bg-white transition-colors focus-within:border-indigo-500 ${
          aboveMaximum ? "border-red-300" : "border-slate-200"
        }`}
      >
        {/* EDITOR HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-4 sm:px-5">
          <label
            htmlFor="written-answer"
            className="flex items-center gap-2 text-sm font-bold text-slate-700"
          >
            <PencilLine size={20} className="text-indigo-600" />

            {config.label}
          </label>

          <span className="rounded-lg bg-indigo-100 px-3 py-1.5 text-xs font-semibold text-indigo-700">
            {wordCount} words
          </span>
        </div>

        {/* TEXT INPUT */}

        <textarea
          id="written-answer"
          disabled={disabled}
          rows={config.rows}
          maxLength={config.maxLength}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          aria-label={config.label}
          aria-invalid={aboveMaximum}
          aria-describedby={isParagraph ? "paragraph-word-status" : undefined}
          placeholder={config.placeholder}
          className="block w-full resize-y bg-white p-4 text-base leading-8 text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-50 sm:p-6 sm:text-lg"
        />

        {/* EDITOR FOOTER */}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 sm:px-5">
          <span className="flex items-center gap-2">
            <AlignLeft size={16} />
            {wordCount} words
          </span>

          <span>
            {text.length.toLocaleString()} / {config.maxLength.toLocaleString()} characters
          </span>
        </div>
      </div>

      {/* PARAGRAPH WORD COUNT */}

      {isParagraph && (
        <div
          className={`rounded-2xl border p-4 sm:p-5 ${
            aboveMaximum
              ? "border-red-200 bg-red-50"
              : withinLimit
                ? "border-green-200 bg-green-50"
                : "border-slate-200 bg-slate-50"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-bold text-slate-700">Word Count</h4>

            <span
              className={`text-sm font-bold ${
                aboveMaximum ? "text-red-700" : withinLimit ? "text-green-700" : "text-indigo-700"
              }`}
            >
              {wordCount} / {maxWords}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Paragraph word count"
            aria-valuemin={0}
            aria-valuemax={maxWords || 1}
            aria-valuenow={Math.min(wordCount, maxWords || 1)}
            className="relative mt-3 h-2.5 overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className={`h-full rounded-full transition-all motion-reduce:transition-none ${
                aboveMaximum ? "bg-red-500" : withinLimit ? "bg-green-600" : "bg-indigo-600"
              }`}
              style={{
                width: `${progress}%`,
              }}
            />

            {maxWords > 0 && (
              <div
                className="absolute top-0 h-full w-0.5 bg-slate-600"
                style={{
                  left: `${Math.min(100, (minWords / maxWords) * 100)}%`,
                }}
              />
            )}
          </div>

          <div className="mt-2 flex justify-between text-xs text-slate-500">
            <span>Minimum: {minWords}</span>

            <span>Maximum: {maxWords}</span>
          </div>

          <div
            id="paragraph-word-status"
            className={`mt-4 flex items-start gap-2 text-sm font-medium ${
              aboveMaximum ? "text-red-700" : withinLimit ? "text-green-700" : "text-slate-600"
            }`}
          >
            {aboveMaximum ? (
              <>
                <AlertCircle size={19} className="shrink-0" />
                Remove {wordCount - maxWords} {wordCount - maxWords === 1 ? "word" : "words"}.
                Maximum word limit exceeded.
              </>
            ) : withinLimit ? (
              <>
                <CheckCircle2 size={19} className="shrink-0" />
                You have reached the required word count.
              </>
            ) : (
              <>
                <Info size={19} className="shrink-0" />
                Write at least {minWords - wordCount} more{" "}
                {minWords - wordCount === 1 ? "word" : "words"}.
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WrittenAnswerPreview;
