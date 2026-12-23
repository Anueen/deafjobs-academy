import {
  ImageIcon,
  ListChecks,
  CheckSquare,
  ArrowLeftRight,
  PencilLine,
  TextCursorInput,
  ListOrdered,
  CircleHelp,
} from "lucide-react";

import ChoicePreview from "./preview/ChoicePreview";
import TrueFalsePreview from "./preview/TrueFalsePreview";
import FillBlankPreview from "./preview/FillBlankPreview";
import MatchingPreview from "./preview/MatchingPreview";
import WordConversionPreview from "./preview/WordConversionPreview";
import WordOrderingPreview from "./preview/WordOrderingPreview";
import WrittenAnswerPreview from "./preview/WrittenAnswerPreview";

const QUESTION_STYLES = {
  mcq: {
    label: "Choose one answer",
    icon: ListChecks,
  },

  multiple_select: {
    label: "Choose all correct answers",
    icon: CheckSquare,
  },

  picture_identification: {
    label: "Look at the picture",
    icon: ImageIcon,
  },

  true_false: {
    label: "Choose True or False",
    icon: CircleHelp,
  },

  fill_blank: {
    label: "Fill in the blanks",
    icon: TextCursorInput,
  },

  matching: {
    label: "Match the correct pairs",
    icon: ArrowLeftRight,
  },

  word_conversion: {
    label: "Change the words",
    icon: PencilLine,
  },

  word_ordering: {
    label: "Put the words in order",
    icon: ListOrdered,
  },

  short_answer: {
    label: "Write your answer",
    icon: PencilLine,
  },

  sentence_correction: {
    label: "Correct the sentence",
    icon: PencilLine,
  },

  paragraph: {
    label: "Write a paragraph",
    icon: PencilLine,
  },

  picture_description: {
    label: "Describe the picture",
    icon: ImageIcon,
  },
};

const QuestionRenderer = ({ question, response, onChange, disabled = false }) => {
  const props = {
    question,
    response,
    onChange,
    disabled,
  };

  const style = QUESTION_STYLES[question.type] || {
    label: "Answer the question",
    icon: CircleHelp,
  };

  const Icon = style.icon;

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
        return (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
            Unsupported question type.
          </p>
        );
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* QUESTION TYPE */}

      <div className="flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
          <Icon size={19} />

          {style.label}
        </div>
      </div>

      {/* QUESTION INSTRUCTION */}

      <div className="space-y-3 text-center">
        {question.instruction && (
          <h3 className="whitespace-pre-wrap break-words text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl">
            {question.instruction}
          </h3>
        )}

        {question.question && (
          <p className="whitespace-pre-wrap break-words text-lg font-medium leading-relaxed text-slate-700 sm:text-xl">
            {question.question}
          </p>
        )}
      </div>

      {/* QUESTION IMAGE */}

      {question.imageUrl && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <img
            src={question.imageUrl}
            alt="Question illustration"
            referrerPolicy="no-referrer"
            className="mx-auto max-h-80 w-full object-contain"
          />
        </div>
      )}

      {/* ANSWER AREA */}

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />

          <span className="text-xs font-semibold text-slate-500">YOUR ANSWER</span>

          <div className="h-px flex-1 bg-slate-200" />
        </div>
        <div key={question.id}>{renderQuestion()}</div>{" "}
      </div>
    </div>
  );
};

export default QuestionRenderer;
