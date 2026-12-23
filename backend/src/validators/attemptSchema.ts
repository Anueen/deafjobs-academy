import { z } from "zod";

import { ATTEMPT_LIMITS } from "../constants/attemptConstants";

export const attemptIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);

export const startAttemptSchema = z
  .object({
    assessmentId: attemptIdSchema,
  })
  .strict();

const responseIdSchema = z.string().min(1).max(128);

const responseTextSchema = z.string().max(ATTEMPT_LIMITS.MAX_RESPONSE_LENGTH);

const responseValueSchema = z.union([
  z.string().max(ATTEMPT_LIMITS.MAX_RESPONSE_LENGTH),

  z.boolean(),

  z.null(),

  z.array(responseTextSchema).max(ATTEMPT_LIMITS.MAX_RESPONSE_ITEMS),

  z.record(
    responseIdSchema,
    z.union([
      responseTextSchema,
      z.array(responseTextSchema).max(ATTEMPT_LIMITS.MAX_RESPONSE_ITEMS),
      z.null(),
    ]),
  ),
]);

export const saveResponseSchema = z
  .object({
    questionId: attemptIdSchema,

    response: responseValueSchema,

    revision: z.number().int().nonnegative(),
  })
  .strict()
  .superRefine((data, context) => {
    const size = new TextEncoder().encode(JSON.stringify(data.response)).byteLength;

    if (size > ATTEMPT_LIMITS.MAX_RESPONSE_BYTES) {
      context.addIssue({
        code: "custom",

        path: ["response"],

        message: "Response exceeds the allowed size.",
      });
    }

    if (
      data.response !== null &&
      typeof data.response === "object" &&
      !Array.isArray(data.response)
    ) {
      if (Object.keys(data.response).length > ATTEMPT_LIMITS.MAX_RESPONSE_ITEMS) {
        context.addIssue({
          code: "custom",

          path: ["response"],

          message: "Too many response items.",
        });
      }
    }
  });

export const submitAttemptSchema = z
  .object({
    version: z.number().int().positive(),
  })
  .strict();

export type StartAttemptInput = z.infer<typeof startAttemptSchema>;

export type SaveResponseInput = z.infer<typeof saveResponseSchema>;

export type SubmitAttemptInput = z.infer<typeof submitAttemptSchema>;
