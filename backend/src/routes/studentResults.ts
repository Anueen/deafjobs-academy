import { Hono } from "hono";

import type { Env } from "../types/env";

import {
  authMiddleware,
} from "../middleware/auth";

import {
  requireRole,
} from "../middleware/role";

import {
  getStudentResults,
} from "../services/resultService";

const studentResults = new Hono<Env>();

studentResults.use(
  "*",
  authMiddleware,
  requireRole("student")
);

studentResults.get("/", async (c) => {
  c.header("Cache-Control", "no-store");

  try {
    const results = await getStudentResults(
      c.env,
      c.get("uid")
    );

    return c.json({
      success: true,
      results,
    });
  } catch (error) {
    console.error(
      "Student results failed:",
      error
    );

    return c.json({
      success: false,
      message: "Unable to load results.",
    }, 500);
  }
});

export default studentResults;
