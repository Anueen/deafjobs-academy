export const createOption = (text = "") => ({
  id: crypto.randomUUID(),
  text,
});

export const createQuestionDefaults = (levelId = "") => ({
  levelId,
  topicId: "",
  type: "mcq",
  instruction: "",
  question: "",
  imageUrl: null,
  difficulty: "easy",
  marks: 1,
  explanation: "",
  active: true,
});

export const createTypeDefaults = (type) => {
  switch (type) {
    case "mcq":
    case "picture_identification":
      return {
        options: Array.from({ length: 4 }, () => createOption()),
        correctAnswer: "",
      };

    case "multiple_select":
      return {
        options: Array.from({ length: 4 }, () => createOption()),
        correctAnswers: [],
      };

    case "fill_blank":
      return {
        sequence: ["", null],
        options: [],
        correctAnswers: [""],
      };

    case "true_false":
      return {
        correctAnswer: true,
      };

    case "matching":
      return {
        leftOptions: [createOption(), createOption()],
        rightOptions: [createOption(), createOption()],
        correctPairs: [],
      };

    case "word_conversion": {
      const word = createOption();

      return {
        words: [word],
        correctAnswers: [
          {
            wordId: word.id,
            answers: [""],
          },
        ],
      };
    }

    case "word_ordering": {
      const words = [createOption(), createOption()];

      return {
        words,
        correctOrder: words.map((word) => word.id),
      };
    }

    case "paragraph":
      return {
        minWords: 20,
        maxWords: 100,
        modelAnswer: "",
      };

    case "short_answer":
    case "sentence_correction":
    case "picture_description":
      return {
        modelAnswer: "",
      };

    default:
      return {};
  }
};
