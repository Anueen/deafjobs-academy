const cleanOptions = (options = []) =>
  options.map((option) => ({
    id: option.id,
    text: option.text.trim(),
  }));

export const buildQuestionPayload = (form, data) => {
  const payload = {
    levelId: form.levelId,
    topicId: form.topicId,
    type: form.type,
    instruction: form.instruction.trim(),
    question: form.question.trim(),
    imageUrl: form.imageUrl?.trim() || null,
    difficulty: form.difficulty,
    marks: Number(form.marks),
    explanation: form.explanation.trim(),
    active: form.active,
  };

  switch (form.type) {
    case "mcq":
    case "picture_identification":
      return {
        ...payload,
        options: cleanOptions(data.options),
        correctAnswer: data.correctAnswer,
      };

    case "multiple_select":
      return {
        ...payload,
        options: cleanOptions(data.options),
        correctAnswers: [...data.correctAnswers],
      };

    case "true_false":
      return {
        ...payload,
        correctAnswer: data.correctAnswer,
      };

    case "fill_blank":
      return {
        ...payload,

        sequence: data.sequence.map((item) =>
          item === null ? null : item.trim(),
        ),

        correctAnswers: data.correctAnswers.map(
          (answer) => answer.trim(),
        ),

        // OMIT EMPTY OPTIONAL OPTIONS
        ...(data.options?.length > 0
          ? {
              options: cleanOptions(data.options),
            }
          : {}),
      };

    case "matching":
      return {
        ...payload,
        leftOptions: cleanOptions(data.leftOptions),
        rightOptions: cleanOptions(data.rightOptions),

        correctPairs: data.correctPairs.map(
          (pair) => ({
            leftId: pair.leftId,
            rightId: pair.rightId,
          }),
        ),
      };

    case "word_conversion":
      return {
        ...payload,
        words: cleanOptions(data.words),

        correctAnswers: data.correctAnswers.map(
          (answer) => ({
            wordId: answer.wordId,

            answers: answer.answers.map(
              (item) => item.trim(),
            ),
          }),
        ),
      };

    case "word_ordering":
      return {
        ...payload,
        words: cleanOptions(data.words),
        correctOrder: [...data.correctOrder],
      };

    case "paragraph":
      return {
        ...payload,
        minWords: Number(data.minWords),
        maxWords: Number(data.maxWords),
        modelAnswer: data.modelAnswer?.trim() || "",
      };

    case "short_answer":
    case "sentence_correction":
    case "picture_description":
      return {
        ...payload,
        modelAnswer: data.modelAnswer?.trim() || "",
      };

    default:
      throw new Error("Unsupported question type.");
  }
};
