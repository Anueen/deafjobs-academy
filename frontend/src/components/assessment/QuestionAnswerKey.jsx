import { ShieldCheck } from "lucide-react";

const QuestionAnswerKey = ({ question, answer }) => {
  const getOptionText = (options, id) =>
    options?.find((item) => item.id === id)?.text || "Unknown option";

  const getAnswers = () => {
    switch (question.type) {
      case "mcq":
      case "picture_identification":
        return [getOptionText(question.options, answer.correctAnswer)];

      case "multiple_select":
        return answer.correctAnswers.map((id) => getOptionText(question.options, id));

      case "true_false":
        return [answer.correctAnswer ? "True" : "False"];

      case "fill_blank":
        return answer.correctAnswers.map((item, index) => `Blank ${index + 1}: ${item}`);

      case "matching":
        return answer.correctPairs.map(
          (pair) =>
            `${getOptionText(question.leftOptions, pair.leftId)} → ${getOptionText(
              question.rightOptions,
              pair.rightId,
            )}`,
        );

      case "word_conversion":
        return answer.correctAnswers.map(
          (item) => `${getOptionText(question.words, item.wordId)} → ${item.answers.join(" / ")}`,
        );

      case "word_ordering":
        return [answer.correctOrder.map((id) => getOptionText(question.words, id)).join(" ")];

      case "short_answer":
      case "sentence_correction":
      case "paragraph":
      case "picture_description":
        return [answer.modelAnswer || "No model answer configured."];

      default:
        return [];
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-green-200 bg-green-50 p-5">
      <div className="flex items-center gap-2 text-green-800">
        <ShieldCheck size={20} />

        <h4 className="font-semibold">Private Answer Key</h4>
      </div>

      <div className="space-y-2">
        {getAnswers().map((item, index) => (
          <div
            key={index}
            className="whitespace-pre-wrap break-words rounded-lg bg-white p-3 text-sm text-green-800"
          >
            {item}
          </div>
        ))}
      </div>

      {answer.explanation && (
        <div className="border-t border-green-200 pt-4">
          <h5 className="text-sm font-semibold text-green-800">Explanation</h5>

          <p className="mt-2 whitespace-pre-wrap break-words text-sm text-green-700">
            {answer.explanation}
          </p>
        </div>
      )}
    </section>
  );
};

export default QuestionAnswerKey;
