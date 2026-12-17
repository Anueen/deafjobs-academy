export const mapQuestionToForm = (details) => {
  const { question, answer } = details;

  const form = {
    levelId: question.levelId,
    topicId: question.topicId,
    type: question.type,
    instruction: question.instruction || "",
    question: question.question || "",
    imageUrl: question.imageUrl || null,
    difficulty: question.difficulty,
    marks: question.marks,
    explanation: answer.explanation || "",
    active: question.active,
  };

  let typeData = {};

  switch (question.type) {
    case "mcq":
    case "picture_identification":
      typeData = {
        options: question.options,
        correctAnswer: answer.correctAnswer,
      };
      break;

    case "multiple_select":
      typeData = {
        options: question.options,
        correctAnswers: answer.correctAnswers,
      };
      break;

    case "true_false":
      typeData = {
        correctAnswer: answer.correctAnswer,
      };
      break;

    case "fill_blank":
      typeData = {
        sequence: question.sequence,
        options: question.options || [],
        correctAnswers: answer.correctAnswers,
      };
      break;

    case "matching":
      typeData = {
        leftOptions: question.leftOptions,
        rightOptions: question.rightOptions,
        correctPairs: answer.correctPairs,
      };
      break;

    case "word_conversion":
      typeData = {
        words: question.words,
        correctAnswers: answer.correctAnswers,
      };
      break;

    case "word_ordering":
      typeData = {
        words: question.words,
        correctOrder: answer.correctOrder,
      };
      break;

    case "paragraph":
      typeData = {
        minWords: question.minWords,
        maxWords: question.maxWords,
        modelAnswer: answer.modelAnswer || "",
      };
      break;

    case "short_answer":
    case "sentence_correction":
    case "picture_description":
      typeData = {
        modelAnswer: answer.modelAnswer || "",
      };
      break;

    default:
      throw new Error("Unsupported question type");
  }

  return {
    form: structuredClone(form),
    typeData: structuredClone(typeData),
  };
};
