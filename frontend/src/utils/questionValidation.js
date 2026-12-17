const hasText = (value) =>
  typeof value === "string" &&
  value.trim().length > 0;

const unique = (values) =>
  new Set(values).size === values.length;

const validateOptions = (options) => {
  if (
    !Array.isArray(options) ||
    options.length < 2 ||
    options.length > 10
  ) {
    return "Add between 2 and 10 options.";
  }

  if (options.some((option) => !hasText(option.text))) {
    return "All options must contain text.";
  }

  if (!unique(options.map((option) => option.id))) {
    return "Option IDs must be unique.";
  }

  if (
    !unique(
      options.map((option) =>
        option.text.trim().toLowerCase(),
      ),
    )
  ) {
    return "Duplicate answer options are not allowed.";
  }

  return null;
};

export const validateQuestion = (form, data) => {
  // COMMON VALIDATION
  if (!form.levelId) return "Select a level.";

  if (!form.topicId) return "Select a topic.";

  if (!hasText(form.instruction)) {
    return "Enter the question instruction.";
  }

  if (
    !Number.isInteger(form.marks) ||
    form.marks < 1 ||
    form.marks > 100
  ) {
    return "Marks must be between 1 and 100.";
  }

  const requiredQuestionTypes = [
    "true_false",
    "short_answer",
    "sentence_correction",
    "paragraph",
  ];

  if (
    requiredQuestionTypes.includes(form.type) &&
    !hasText(form.question)
  ) {
    return "Enter the question or statement.";
  }

  // PICTURE VALIDATION
  if (
    [
      "picture_identification",
      "picture_description",
    ].includes(form.type)
  ) {
    try {
      const url = new URL(form.imageUrl);

      if (url.protocol !== "https:") {
        return "Picture URL must use HTTPS.";
      }
    } catch {
      return "Enter a valid picture URL.";
    }
  }

  switch (form.type) {
    // SINGLE CHOICE
    case "mcq":
    case "picture_identification": {
      const error = validateOptions(data.options);

      if (error) return error;

      if (
        !data.options.some(
          (option) => option.id === data.correctAnswer,
        )
      ) {
        return "Select the correct answer.";
      }

      break;
    }

    // MULTIPLE SELECTION
    case "multiple_select": {
      const error = validateOptions(data.options);

      if (error) return error;

      const answers = data.correctAnswers || [];

      if (answers.length < 2) {
        return "Select at least two correct answers.";
      }

      if (
        !unique(answers) ||
        answers.some(
          (id) =>
            !data.options.some(
              (option) => option.id === id,
            ),
        )
      ) {
        return "Invalid correct answer selection.";
      }

      break;
    }

    // TRUE OR FALSE
    case "true_false": {
      if (typeof data.correctAnswer !== "boolean") {
        return "Select True or False.";
      }

      break;
    }

    // FILL IN THE BLANKS
    case "fill_blank": {
      const sequence = data.sequence || [];
      const answers = data.correctAnswers || [];
      const options = data.options || [];

      if (
        sequence.length < 2 ||
        sequence.length > 50
      ) {
        return "Add between 2 and 50 sequence items.";
      }

      const blankCount = sequence.filter(
        (item) => item === null,
      ).length;

      if (blankCount < 1 || blankCount > 20) {
        return "Add between 1 and 20 blanks.";
      }

      if (
        sequence.some(
          (item) => item !== null && !hasText(item),
        )
      ) {
        return "Complete all sequence text fields.";
      }

      if (
        answers.length !== blankCount ||
        answers.some((answer) => !hasText(answer))
      ) {
        return "Enter the correct answer for every blank.";
      }

      if (options.length > 0) {
        const error = validateOptions(options);

        if (error) return error;

        const optionTexts = options.map(
          (option) => option.text.trim(),
        );

        if (
          answers.some(
            (answer) =>
              !optionTexts.includes(answer.trim()),
          )
        ) {
          return "Every correct answer must exist in the answer options.";
        }
      }

      break;
    }

    // MATCHING
    case "matching": {
      const left = data.leftOptions || [];
      const right = data.rightOptions || [];
      const pairs = data.correctPairs || [];

      const leftError = validateOptions(left);
      const rightError = validateOptions(right);

      if (leftError) return `Column A: ${leftError}`;

      if (rightError) return `Column B: ${rightError}`;

      if (
        left.length !== right.length ||
        pairs.length !== left.length
      ) {
        return "Configure a correct match for every word.";
      }

      if (
        !unique(pairs.map((pair) => pair.leftId)) ||
        !unique(pairs.map((pair) => pair.rightId))
      ) {
        return "Each word must have one unique match.";
      }

      if (
        pairs.some(
          (pair) =>
            !left.some(
              (item) => item.id === pair.leftId,
            ) ||
            !right.some(
              (item) => item.id === pair.rightId,
            ),
        )
      ) {
        return "Invalid matching pair.";
      }

      break;
    }

    // WORD CONVERSION
    case "word_conversion": {
      const words = data.words || [];
      const answers = data.correctAnswers || [];

      if (words.length < 1 || words.length > 20) {
        return "Add between 1 and 20 words.";
      }

      if (
        words.some((word) => !hasText(word.text))
      ) {
        return "Complete all original words.";
      }

      if (
        !unique(words.map((word) => word.id)) ||
        !unique(answers.map((answer) => answer.wordId))
      ) {
        return "Duplicate word IDs are not allowed.";
      }

      if (answers.length !== words.length) {
        return "Configure answers for every word.";
      }

      for (const word of words) {
        const entry = answers.find(
          (answer) => answer.wordId === word.id,
        );

        if (
          !entry ||
          entry.answers.length < 1 ||
          entry.answers.length > 10 ||
          entry.answers.some(
            (answer) => !hasText(answer),
          )
        ) {
          return `Enter valid answers for "${word.text}".`;
        }
      }

      break;
    }

    // WORD ORDERING
    case "word_ordering": {
      const words = data.words || [];
      const order = data.correctOrder || [];

      if (words.length < 2 || words.length > 30) {
        return "Add between 2 and 30 words.";
      }

      if (
        words.some((word) => !hasText(word.text))
      ) {
        return "Complete all word fields.";
      }

      if (
        !unique(words.map((word) => word.id)) ||
        order.length !== words.length ||
        !unique(order) ||
        order.some(
          (id) =>
            !words.some((word) => word.id === id),
        )
      ) {
        return "Configure the complete correct word order.";
      }

      break;
    }

    // SENTENCE CORRECTION
    case "sentence_correction": {
      if (!hasText(data.modelAnswer)) {
        return "Enter the corrected sentence.";
      }

      break;
    }

    // PARAGRAPH
    case "paragraph": {
      if (
        !Number.isInteger(data.minWords) ||
        !Number.isInteger(data.maxWords) ||
        data.minWords < 1 ||
        data.minWords > 1000 ||
        data.maxWords < data.minWords ||
        data.maxWords > 2000
      ) {
        return "Enter valid minimum and maximum word limits.";
      }

      break;
    }

    case "short_answer":
    case "picture_description":
      break;

    default:
      return "Unsupported question type.";
  }

  return null;
};
