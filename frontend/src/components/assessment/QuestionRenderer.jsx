import ChoicePreview from "./preview/ChoicePreview";
import TrueFalsePreview from "./preview/TrueFalsePreview";
import FillBlankPreview from "./preview/FillBlankPreview";
import MatchingPreview from "./preview/MatchingPreview";
import WordConversionPreview from "./preview/WordConversionPreview";
import WordOrderingPreview from "./preview/WordOrderingPreview";
import WrittenAnswerPreview from "./preview/WrittenAnswerPreview";

const QuestionRenderer = ({ question, response, onChange, disabled = false }) => {
  const props = {
    question,
    response,
    onChange,
    disabled,
  };

  const renderQuestion = () => {
    switch (question.type) {
      case "mcq":
      case "multiple_select":
      case "picture_identification":
        return <ChoicePreview {...props} />;

      case "true_false":
        return <TrueFalsePreview {...props} />;

      case "fill_blank":
        return <FillBlankPreview {...props} />;

      case "matching":
        return <MatchingPreview {...props} />;

      case "word_conversion":
        return <WordConversionPreview {...props} />;

      case "word_ordering":
        return <WordOrderingPreview {...props} />;

      case "short_answer":
      case "sentence_correction":
      case "paragraph":
      case "picture_description":
        return <WrittenAnswerPreview {...props} />;

      default:
        return <p className="text-red-600">Unsupported question type.</p>;
    }
  };

  return (
    <div className="space-y-6">
      {/* INSTRUCTION */}
      <h3 className="text-lg font-bold text-slate-900 sm:text-xl">{question.instruction}</h3>

      {/* QUESTION TEXT */}
      {question.question && (
        <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-slate-700">
          {question.question}
        </p>
      )}

      {/* QUESTION IMAGE */}
      {question.imageUrl && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <img
            src={question.imageUrl}
            alt="Question illustration"
            referrerPolicy="no-referrer"
            className="mx-auto max-h-72 w-full object-contain"
          />
        </div>
      )}

      {/* DYNAMIC QUESTION */}
      {renderQuestion()}
    </div>
  );
};

export default QuestionRenderer;
