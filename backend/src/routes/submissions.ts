import { Hono } from "hono";

import type { Env } from "../types/env";

import { authMiddleware } from "../middleware/auth";

import { requireRole } from "../middleware/role";

import { getSubmissions, getSubmissionDetails } from "../services/submissionService";
import { bodyLimit } from "hono/body-limit";

import { manualGradingSchema } from "../validators/gradingSchema";

import { saveManualGrades } from "../services/manualGradingService";
import { publishResult } from "../services/resultService";
import { gradeSubmission } from "../services/submissionGradingService";

import { AttemptValidationError } from "../utils/attemptUtils";

import { FirestoreError } from "../services/firestoreAdmin";

const submissions = new Hono<Env>();

submissions.use("*", authMiddleware, requireRole("teacher"));

submissions.use("*", async (c, next) => {
  c.header("Cache-Control", "no-store");

  await next();
});

submissions.get("/", async (c) => {
  const data = await getSubmissions(c.env);

  return c.json({
    success: true,
    submissions: data,
  });
});

submissions.get("/:id", async (c) => {
  const id = c.req.param("id");

  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
    return c.json(
      {
        success: false,
        message: "Invalid submission ID.",
      },
      400,
    );
  }

  const submission = await getSubmissionDetails(c.env, id);

  return c.json({
    success: true,
    submission,
  });
});

submissions.post("/:id/grade", async (c) => {
  const id = c.req.param("id");

  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
    return c.json(
      {
        success: false,
        message: "Invalid submission ID.",
      },
      400,
    );
  }

  const result = await gradeSubmission(c.env, id, c.get("uid"));

  return c.json({
    success: true,
    message: "Grading processed successfully.",
    result,
  });
});

submissions.onError((error, c) => {
  if (error instanceof AttemptValidationError) {
    return c.json(
      {
        success: false,
        message: error.message,
      },
      error.status,
    );
  }

  if (error instanceof FirestoreError && [409, 412].includes(error.status)) {
    return c.json(
      {
        success: false,
        message: "Submission changed. Please refresh.",
      },
      409,
    );
  }

  console.error("Submission operation failed:", error);

  return c.json(
    {
      success: false,
      message: "Unable to process submission.",
    },
    500,
  );
});
submissions.post(
  "/:id/manual-grade",

  bodyLimit({
    maxSize: 512 * 1024,
  }),

  async (c) => {
    const id = c.req.param("id");

    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return c.json(
        {
          success: false,
          message: "Invalid submission ID.",
        },
        400,
      );
    }

    const body = await c.req.json().catch(() => null);

    const parsed = manualGradingSchema.safeParse(body);

    if (!parsed.success) {
      return c.json(
        {
          success: false,

          message: parsed.error.issues[0]?.message || "Invalid grading data.",
        },
        400,
      );
    }

    const result = await saveManualGrades(c.env, id, c.get("uid"), parsed.data);

    return c.json({
      success: true,
      message: "Manual grading completed.",
      result,
    });
  },
);
submissions.post(
  "/:id/publish-result",
  async (c) => {
    const id = c.req.param("id");

    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      return c.json({
        success: false,
        message: "Invalid submission ID.",
      }, 400);
    }

    const result = await publishResult(
      c.env,
      id,
      c.get("uid")
    );

    return c.json({
      success: true,
      message: "Result published successfully.",
      result,
    });
  }
);
export default submissions;
