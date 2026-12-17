const normalize = (value) =>
  String(value ?? "").trim().toLowerCase();

const equalArrays = (first, second) =>
  first.length === second.length &&
  first.every((value, index) => value === second[index]);

const equalSets = (first, second) =>
  equalArrays([...first].sort(), [...second].sort());

export const evaluateAnswer = (
  question,
  answer,
  response,
) => {
  const marks = question.marks;

  if (question.gradingMode === "manual") {
    return {
      manual: true,
      score: null,
      total: marks,
    };
  }

  let correct = 0;
  let total = 1;

  switch (question.type) {
    case "mcq":
    case "picture_identification":
    case "true_false":
      correct =
        response === answer.correctAnswer ? 1 : 0;
      break;

    case "multiple_select":
      correct = equalSets(
        response || [],
        answer.correctAnswers,
      )
        ? 1
        : 0;
      break;

    case "fill_blank":
      total = answer.correctAnswers.length;

      correct = answer.correctAnswers.filter(
        (item, index) =>
          normalize(response?.[index]) === normalize(item),
      ).length;
      break;

    case "matching":
      total = answer.correctPairs.length;

      correct = answer.correctPairs.filter(
        (pair) =>
          response?.[pair.leftId] === pair.rightId,
      ).length;
      break;

    case "word_conversion":
      total = answer.correctAnswers.length;

      correct = answer.correctAnswers.filter((item) =>
        item.answers.some(
          (accepted) =>
            normalize(response?.[item.wordId]) ===
            normalize(accepted),
        ),
      ).length;
      break;

    case "word_ordering":
      correct = equalArrays(
        response || [],
        answer.correctOrder,
      )
        ? 1
        : 0;
      break;

    default:
      throw new Error("Unsupported question type.");
  }

  return {
    manual: false,
    correct: correct === total,
    correctCount: correct,
    totalCount: total,
    score: Number(
      ((correct / total) * marks).toFixed(2),
    ),
    total: marks,
  };
};
