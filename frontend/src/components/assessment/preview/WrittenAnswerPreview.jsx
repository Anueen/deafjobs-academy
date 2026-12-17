const WrittenAnswerPreview = ({ question, response, onChange, disabled }) => {
  const text = response || "";

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const isParagraph = question.type === "paragraph";

  const isLongAnswer = ["paragraph", "picture_description"].includes(question.type);

  return (
    <div className="space-y-3">
      {isParagraph && (
        <div className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-700">
          Write between {question.minWords} and {question.maxWords} words.
        </div>
      )}

      <textarea
        disabled={disabled}
        rows={isLongAnswer ? 9 : 4}
        maxLength={isLongAnswer ? 15000 : 5000}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Your written answer"
        placeholder="Write your answer here..."
        className="w-full resize-y rounded-xl border-2 border-slate-200 p-4 text-sm leading-relaxed outline-none focus:border-indigo-500"
      />

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{wordCount} words</span>
        <span>{text.length} characters</span>
      </div>

      {isParagraph && wordCount > question.maxWords && (
        <p className="text-sm text-red-600">Maximum word limit exceeded.</p>
      )}
    </div>
  );
};

export default WrittenAnswerPreview;
