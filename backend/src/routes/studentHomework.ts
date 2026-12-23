import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";

import type { Env } from "../types/env";

import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";

import { HOMEWORK_LIMITS } from "../constants/homework";

import {
  submitPhotoHomework,
  getHomeworkSubmissions,
} from "../services/homeworkSubmissionService";
import {
  AttemptValidationError,
} from "../utils/attemptUtils";

const studentHomework = new Hono<Env>();

studentHomework.use(
  "*",
  authMiddleware,
  requireRole("student")
);

studentHomework.use("*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  await next();
});

studentHomework.post(
  "/:id/submit",

  bodyLimit({
    maxSize: HOMEWORK_LIMITS.MAX_REQUEST_SIZE,

    onError: (c) =>
      c.json(
        {
          success: false,
          message: "Homework upload is too large.",
        },
        413
      ),
  }),

  async (c) => {
    try {
      const assessmentId = c.req.param("id");

      if (
        !/^[a-zA-Z0-9_-]{1,128}$/.test(
          assessmentId
        )
      ) {
        return c.json(
          {
            success: false,
            message: "Invalid homework ID.",
          },
          400
        );
      }

      const studentUid = c.get("uid");

      const contentType =
        c.req.header("Content-Type") ?? "";

      if (
        !contentType
          .toLowerCase()
          .startsWith("multipart/form-data")
      ) {
        return c.json(
          {
            success: false,
            message: "Invalid upload format.",
          },
          400
        );
      }

      const formData = await c.req.formData();

      const entries = formData.getAll("photos");

      if (
        entries.some(
          (entry) => typeof entry === "string"
        )
      ) {
        return c.json(
          {
            success: false,
            message: "Invalid photo files.",
          },
          400
        );
      }

      const files = entries as File[];

      const submission =
        await submitPhotoHomework(
          c.env,
          assessmentId,
          studentUid,
          files
        );

      return c.json(
        {
          success: true,
          message: "Homework submitted successfully.",
          submission,
        },
        201
      );
    } catch (error) {
      if (error instanceof AttemptValidationError) {
        return c.json(
          {
            success: false,
            message: error.message,
          },
          error.status
        );
      }

      console.error(
        "Homework submission failed:",
        error
      );

      return c.json(
        {
          success: false,
          message: "Unable to submit homework.",
        },
        500
      );
    }
  }
);
studentHomework.get(
  "/:id/submissions",
  async (c) => {
    try {
      const assessmentId = c.req.param("id");

      if (
        !/^[a-zA-Z0-9_-]{1,128}$/.test(
          assessmentId
        )
      ) {
        return c.json(
          {
            success: false,
            message: "Invalid homework ID.",
          },
          400
        );
      }

      const submissions =
        await getHomeworkSubmissions(
          c.env,
          assessmentId,
          c.get("uid")
        );

      return c.json({
        success: true,
        submissions,
      });
    } catch (error) {
      console.error(
        "Homework history failed:",
        error
      );

      return c.json(
        {
          success: false,
          message: "Unable to load homework history.",
        },
        500
      );
    }
  }
);

export default studentHomework;
