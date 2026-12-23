import { z } from "zod";

import {
  GRADING_LIMITS,
} from "../constants/grading";

const marksSchema = z
  .number()
  .finite()
  .min(0)
  .max(GRADING_LIMITS.MAX_TOTAL_MARKS)
  .refine(
    (value) =>
      Math.abs(
        value * 100 - Math.round(value * 100)
      ) < 0.000001,
    "Marks must have at most two decimal places."
  );

export const manualGradingSchema = z
  .object({
    grades: z.array(
      z.object({
        questionId: z
          .string()
          .regex(/^[a-zA-Z0-9_-]{1,128}$/),

        obtainedMarks: marksSchema,

        feedback: z
          .string()
          .trim()
          .max(GRADING_LIMITS.MAX_FEEDBACK_LENGTH)
          .default(""),
      }).strict()
    )
    .max(GRADING_LIMITS.MAX_QUESTIONS)
    .default([]),

    photoMarks: marksSchema.optional(),

    remarks: z
      .string()
      .trim()
      .max(GRADING_LIMITS.MAX_REMARKS_LENGTH)
      .default(""),
  })
  .strict()
  .superRefine((data, ctx) => {
    const ids = data.grades.map(
      (grade) => grade.questionId
    );

    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["grades"],
        message: "Duplicate question grades.",
      });
    }

    if (
      data.photoMarks !== undefined &&
      data.grades.length > 0
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "Photo and question grading cannot be combined.",
      });
    }
  });

export type ManualGradingInput =
  z.infer<typeof manualGradingSchema>;
