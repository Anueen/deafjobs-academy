import { Hono } from "hono";

import type { Env } from "../types/env";

import { authMiddleware } from "../middleware/auth";

import { requireRole } from "../middleware/role";

import {
  getStudentAssessments,
  getStudentAssessmentById,
  StudentAssessmentError,
} from "../services/studentAssessmentService";

const studentAssessments = new Hono<Env>();

studentAssessments.use("*", authMiddleware, requireRole("student"));

studentAssessments.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");

  await next();
});

// ==========================================
// GET ALL ASSIGNED ASSESSMENTS
// ==========================================

studentAssessments.get("/", async (c) => {
  try {
    const studentUid = c.get("uid");

    const assessments = await getStudentAssessments(c.env, studentUid);

    return c.json({
      success: true,

      serverTime: new Date().toISOString(),

      total: assessments.length,

      assessments,
    });
  } catch (error) {
    if (error instanceof StudentAssessmentError) {
      return c.json(
        {
          success: false,
          message: error.message,
        },
        error.status,
      );
    }

    console.error("Student assessments error:", error);

    return c.json(
      {
        success: false,
        message: "Unable to load assessments.",
      },
      500,
    );
  }
});

// ==========================================
// GET ASSESSMENT DETAILS
// ==========================================

studentAssessments.get("/:id", async (c) => {
  try {
    const assessmentId = c.req.param("id");

    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(assessmentId)) {
      return c.json(
        {
          success: false,
          message: "Invalid assessment ID.",
        },
        400,
      );
    }

    const assessment = await getStudentAssessmentById(c.env, c.get("uid"), assessmentId);

    return c.json({
      success: true,

      serverTime: new Date().toISOString(),

      assessment,
    });
  } catch (error) {
    if (error instanceof StudentAssessmentError) {
      return c.json(
        {
          success: false,
          message: error.message,
        },
        error.status,
      );
    }

    console.error("Student assessment details error:", error);

    return c.json(
      {
        success: false,
        message: "Unable to load assessment.",
      },
      500,
    );
  }
});

export default studentAssessments;
