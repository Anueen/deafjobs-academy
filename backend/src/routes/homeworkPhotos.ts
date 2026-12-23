import { Hono } from "hono";

import type { Env } from "../types/env";

import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";

import {
  readSubmissionPhoto,
} from "../services/homeworkPhotoService";

import {
  AttemptValidationError,
} from "../utils/attemptUtils";

const homeworkPhotos = new Hono<Env>();

homeworkPhotos.use(
  "*",
  authMiddleware,
  requireRole("teacher", "student")
);

homeworkPhotos.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");

  await next();
});

homeworkPhotos.get(
  "/:submissionId/:index",
  async (c) => {
    try {
      const submissionId =
        c.req.param("submissionId");

      const index = c.req.param("index");

      if (
        !/^[a-zA-Z0-9_-]{1,128}$/.test(
          submissionId
        ) ||
        !/^[0-4]$/.test(index)
      ) {
        return c.json(
          {
            success: false,
            message: "Invalid photo request.",
          },
          400
        );
      }

      const profile = c.get("profile");

      const object = await readSubmissionPhoto(
        c.env,
        submissionId,
        Number(index),
        c.get("uid"),
        profile.role
      );

      return new Response(object.body, {
        headers: {
          "Content-Type": "image/jpeg",

          "Content-Length": String(
            object.size
          ),

          "Cache-Control": "private, no-store",

          "X-Content-Type-Options": "nosniff",

          "Content-Disposition": "inline",
        },
      });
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
        "Homework photo access failed:",
        error
      );

      return c.json(
        {
          success: false,
          message: "Unable to load photo.",
        },
        500
      );
    }
  }
);

export default homeworkPhotos;
