import { Hono } from "hono";

import { bodyLimit } from "hono/body-limit";

import type { Env } from "../types/env";

import { authMiddleware } from "../middleware/auth";

import { requireRole } from "../middleware/role";

import { submitAttempt } from "../services/attemptSubmissionService";

import { submitAttemptSchema } from "../validators/attemptSchema";

import { saveAttemptResponse } from "../services/attemptResponseService";

import { saveResponseSchema } from "../validators/attemptSchema";

import { startAttempt, getAttemptById } from "../services/attemptService";

import { startAttemptSchema, attemptIdSchema } from "../validators/attemptSchema";

import { AttemptValidationError } from "../utils/attemptUtils";

const studentAttempts = new Hono<Env>();

studentAttempts.use("*", authMiddleware, requireRole("student"));

studentAttempts.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");

  await next();
});

// ==========================================
// START OR RESUME
// ==========================================

studentAttempts.post(
  "/start",

  bodyLimit({
    maxSize: 4096,
  }),

  async (c) => {
    try {
      const body = await c.req.json().catch(() => null);

      const parsed = startAttemptSchema.safeParse(body);

      if (!parsed.success) {
        return c.json(
          {
            success: false,

            message: "Invalid assessment ID.",
          },
          400,
        );
      }

      const result = await startAttempt(
        c.env,

        parsed.data.assessmentId,

        c.get("uid"),
      );

      return c.json({
        success: true,

        serverTime: new Date().toISOString(),

        ...result,
      });
    } catch (error) {
      if (error instanceof AttemptValidationError) {
        return c.json(
          {
            success: false,

            message: error.message,
          },

          error.status,
        );
      }

      console.error("Start attempt error:", error);

      return c.json(
        {
          success: false,

          message: "Unable to start assessment.",
        },
        500,
      );
    }
  },
);

// ==========================================
// GET EXISTING ATTEMPT
// ==========================================

studentAttempts.get("/:id", async (c) => {
  try {
    const parsed = attemptIdSchema.safeParse(c.req.param("id"));

    if (!parsed.success) {
      return c.json(
        {
          success: false,

          message: "Invalid attempt ID.",
        },
        400,
      );
    }

    const attempt = await getAttemptById(
      c.env,

      parsed.data,

      c.get("uid"),
    );

    return c.json({
      success: true,

      serverTime: new Date().toISOString(),

      attempt,
    });
  } catch (error) {
    if (error instanceof AttemptValidationError) {
      return c.json(
        {
          success: false,

          message: error.message,
        },

        error.status,
      );
    }

    console.error("Get attempt error:", error);

    return c.json(
      {
        success: false,

        message: "Unable to load attempt.",
      },
      500,
    );
  }
});
studentAttempts.put(
  "/:id/response",

  bodyLimit({
    maxSize: 128 * 1024,
  }),

  async (c) => {
    try {
      const attemptId = attemptIdSchema.safeParse(c.req.param("id"));

      const body = await c.req.json().catch(() => null);

      const parsed = saveResponseSchema.safeParse(body);

      if (!attemptId.success || !parsed.success) {
        return c.json(
          {
            success: false,

            message: "Invalid answer data.",
          },
          400,
        );
      }

      const result = await saveAttemptResponse(
        c.env,

        attemptId.data,

        c.get("uid"),

        parsed.data,
      );

      return c.json({
        success: true,

        ...result,
      });
    } catch (error) {
      if (error instanceof AttemptValidationError) {
        return c.json(
          {
            success: false,

            message: error.message,
          },

          error.status,
        );
      }

      console.error("Save response error:", error);

      return c.json(
        {
          success: false,

          message: "Unable to save answer.",
        },
        500,
      );
    }
  },
);

studentAttempts.post(
  "/:id/submit",

  bodyLimit({
    maxSize: 4096,
  }),

  async (c) => {
    try {
      const attemptId = attemptIdSchema.safeParse(c.req.param("id"));

      const body = await c.req.json().catch(() => null);

      const parsed = submitAttemptSchema.safeParse(body);

      if (!attemptId.success || !parsed.success) {
        return c.json(
          {
            success: false,
            message: "Invalid submission request.",
          },
          400,
        );
      }

      const result = await submitAttempt(c.env, attemptId.data, c.get("uid"), parsed.data.version);

      return c.json({
        success: true,

        message: "Assessment submitted successfully.",

        ...result,
      });
    } catch (error) {
      if (error instanceof AttemptValidationError) {
        return c.json(
          {
            success: false,
            message: error.message,
          },
          error.status,
        );
      }

      console.error("Submission error:", error);

      return c.json(
        {
          success: false,
          message: "Unable to submit assessment.",
        },
        500,
      );
    }
  },
);

export default studentAttempts;
