const hasText = (value) =>
  typeof value === "string" &&
  value.trim().length > 0;

export const isResponseComplete = (
  question,
  response,
) => {
  switch (question.type) {
    case "mcq":
    case "picture_identification":
      return question.options.some(
        (option) => option.id === response,
      );

    case "multiple_select":
      return (
        Array.isArray(response) &&
        response.length > 0
      );

    case "true_false":
      return typeof response === "boolean";

    case "fill_blank": {
      const blankCount = question.sequence.filter(
        (item) => item === null,
      ).length;

      return (
        Array.isArray(response) &&
        response.length === blankCount &&
        response.every(hasText)
      );
    }

    case "matching":
      return question.leftOptions.every(
        (item) => Boolean(response?.[item.id]),
      );

    case "word_conversion":
      return question.words.every(
        (word) => hasText(response?.[word.id]),
      );

    case "word_ordering":
      return (
        Array.isArray(response) &&
        response.length === question.words.length
      );

    case "paragraph": {
      if (!hasText(response)) return false;

      const count = response
        .trim()
        .split(/\s+/).length;

      return (
        count >= question.minWords &&
        count <= question.maxWords
      );
    }

    case "short_answer":
    case "sentence_correction":
    case "picture_description":
      return hasText(response);

    default:
      return false;
  }
};
