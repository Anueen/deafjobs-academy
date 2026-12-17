import { z } from "zod";

import { QUESTION_DIFFICULTIES } from "../constants/questionTypes";

// COMMON VALIDATION
const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);

const wordSchema = z.string().trim().min(1).max(500);

// IMAGE VALIDATION
const imageSchema = z
  .url()
  .max(2048)
  .refine((url) => url.startsWith("https://"), "Image must use HTTPS");

// QUESTION OPTIONS
const optionSchema = z
  .object({
    id: idSchema,
    text: wordSchema,
  })
  .strict();

const optionsSchema = z
  .array(optionSchema)
  .min(2)
  .max(10)
  .refine(
    (options) => new Set(options.map((option) => option.id)).size === options.length,
    "Option IDs must be unique",
  );

// COMMON QUESTION FIELDS
const baseSchema = z.object({
  levelId: z.enum(["level-1", "level-2", "level-3"]),

  topicId: idSchema,

  instruction: z.string().trim().min(1).max(300),

  question: z.string().trim().max(5000).default(""),

  imageUrl: imageSchema.nullable().default(null),

  difficulty: z.enum(QUESTION_DIFFICULTIES),

  marks: z.number().int().min(1).max(100),

  explanation: z.string().trim().max(2000).default(""),

  active: z.boolean().default(true),
});

// 1. SINGLE CHOICE
const mcqSchema = baseSchema
  .extend({
    type: z.literal("mcq"),

    options: optionsSchema,

    correctAnswer: idSchema,
  })
  .strict();

// 2. MULTIPLE SELECTION
const multipleSelectSchema = baseSchema
  .extend({
    type: z.literal("multiple_select"),

    options: optionsSchema,

    correctAnswers: z.array(idSchema).min(2).max(10),
  })
  .strict();

// 3. FILL IN THE BLANKS
const fillBlankSchema = baseSchema
  .extend({
    type: z.literal("fill_blank"),

    sequence: z.array(wordSchema.nullable()).min(2).max(50),

    options: optionsSchema.optional(),

    correctAnswers: z.array(wordSchema).min(1).max(20),
  })
  .strict();

// 4. TRUE OR FALSE
const trueFalseSchema = baseSchema
  .extend({
    type: z.literal("true_false"),

    question: z.string().trim().min(1).max(5000),

    correctAnswer: z.boolean(),
  })
  .strict();

// 5. MATCHING
const matchingSchema = baseSchema
  .extend({
    type: z.literal("matching"),

    leftOptions: optionsSchema,

    rightOptions: optionsSchema,

    correctPairs: z
      .array(
        z
          .object({
            leftId: idSchema,
            rightId: idSchema,
          })
          .strict(),
      )
      .min(2)
      .max(10),
  })
  .strict();

// 6. WORD CONVERSION
const wordConversionSchema = baseSchema
  .extend({
    type: z.literal("word_conversion"),

    words: z.array(optionSchema).min(1).max(20),

    correctAnswers: z
      .array(
        z
          .object({
            wordId: idSchema,
            answers: z.array(wordSchema).min(1).max(10),
          })
          .strict(),
      )
      .min(1)
      .max(20),
  })
  .strict();

// 7. PICTURE IDENTIFICATION
const pictureIdentificationSchema = baseSchema
  .extend({
    type: z.literal("picture_identification"),

    imageUrl: imageSchema,

    options: optionsSchema,

    correctAnswer: idSchema,
  })
  .strict();

// 8. WORD ORDERING
const wordOrderingSchema = baseSchema
  .extend({
    type: z.literal("word_ordering"),

    words: z.array(optionSchema).min(2).max(30),

    correctOrder: z.array(idSchema).min(2).max(30),
  })
  .strict();

// 9. SHORT ANSWER
const shortAnswerSchema = baseSchema
  .extend({
    type: z.literal("short_answer"),

    question: z.string().trim().min(1).max(5000),

    modelAnswer: z.string().trim().max(5000).default(""),
  })
  .strict();

// 10. SENTENCE CORRECTION
const sentenceCorrectionSchema = baseSchema
  .extend({
    type: z.literal("sentence_correction"),

    question: z.string().trim().min(1).max(5000),

    modelAnswer: z.string().trim().min(1).max(5000),
  })
  .strict();

// 11. PARAGRAPH WRITING
const paragraphSchema = baseSchema
  .extend({
    type: z.literal("paragraph"),

    question: z.string().trim().min(1).max(5000),

    minWords: z.number().int().min(1).max(1000),

    maxWords: z.number().int().min(1).max(2000),

    modelAnswer: z.string().trim().max(15000).default(""),
  })
  .strict();

// 12. PICTURE DESCRIPTION
const pictureDescriptionSchema = baseSchema
  .extend({
    type: z.literal("picture_description"),

    imageUrl: imageSchema,

    modelAnswer: z.string().trim().max(15000).default(""),
  })
  .strict();

// COMBINE ALL QUESTION TYPES
export const questionSchema = z
  .discriminatedUnion("type", [
    mcqSchema,
    multipleSelectSchema,
    fillBlankSchema,
    trueFalseSchema,
    matchingSchema,
    wordConversionSchema,
    pictureIdentificationSchema,
    wordOrderingSchema,
    shortAnswerSchema,
    sentenceCorrectionSchema,
    paragraphSchema,
    pictureDescriptionSchema,
  ])
  .superRefine((data, ctx) => {
    const addError = (field: string, message: string) => {
      ctx.addIssue({
        code: "custom",
        path: [field],
        message,
      });
    };

    switch (data.type) {
      case "mcq":
      case "picture_identification": {
        if (!data.options.some((option) => option.id === data.correctAnswer)) {
          addError("correctAnswer", "Correct answer must exist in options");
        }

        break;
      }

      case "multiple_select": {
        const optionIds = data.options.map((option) => option.id);

        if (!data.correctAnswers.every((id) => optionIds.includes(id))) {
          addError("correctAnswers", "Invalid correct answers");
        }

        if (new Set(data.correctAnswers).size !== data.correctAnswers.length) {
          addError("correctAnswers", "Duplicate answers are not allowed");
        }

        break;
      }

      case "fill_blank": {
        const blankCount = data.sequence.filter((item) => item === null).length;

        if (blankCount === 0 || blankCount !== data.correctAnswers.length) {
          addError("correctAnswers", "Every blank must have one correct answer");
        }

        if (
          data.options &&
          !data.correctAnswers.every((answer) =>
            data.options?.some((option) => option.text === answer),
          )
        ) {
          addError("correctAnswers", "Answers must exist in options");
        }

        break;
      }

      case "matching": {
        const leftIds = data.leftOptions.map((option) => option.id);

        const rightIds = data.rightOptions.map((option) => option.id);

        const validPairs = data.correctPairs.every(
          (pair) => leftIds.includes(pair.leftId) && rightIds.includes(pair.rightId),
        );

        const uniqueLeft = new Set(data.correctPairs.map((pair) => pair.leftId));

        const uniqueRight = new Set(data.correctPairs.map((pair) => pair.rightId));

        if (
          !validPairs ||
          leftIds.length !== rightIds.length ||
          data.correctPairs.length !== leftIds.length ||
          uniqueLeft.size !== data.correctPairs.length ||
          uniqueRight.size !== data.correctPairs.length
        ) {
          addError("correctPairs", "Every word must have one unique matching pair");
        }

        break;
      }

      case "word_conversion": {
        const wordIds = data.words.map((word) => word.id);

        const answerIds = data.correctAnswers.map((answer) => answer.wordId);

        if (
          new Set(wordIds).size !== wordIds.length ||
          new Set(answerIds).size !== answerIds.length ||
          wordIds.length !== answerIds.length ||
          !wordIds.every((id) => answerIds.includes(id))
        ) {
          addError("correctAnswers", "Every word must have an answer");
        }

        break;
      }

      case "word_ordering": {
        const wordIds = data.words.map((word) => word.id);

        if (
          new Set(wordIds).size !== wordIds.length ||
          new Set(data.correctOrder).size !== data.correctOrder.length ||
          data.correctOrder.length !== wordIds.length ||
          !data.correctOrder.every((id) => wordIds.includes(id))
        ) {
          addError("correctOrder", "Invalid word ordering");
        }

        break;
      }

      case "paragraph": {
        if (data.maxWords < data.minWords) {
          addError("maxWords", "Maximum words must be greater than or equal to minimum words");
        }

        break;
      }
    }
  });

// TYPESCRIPT QUESTION TYPE
export type QuestionInput = z.infer<typeof questionSchema>;
