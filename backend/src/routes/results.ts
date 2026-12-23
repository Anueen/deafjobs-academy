import { Hono } from "hono";

import type { Env } from "../types/env";

import {
  authMiddleware,
} from "../middleware/auth";

import {
  requireRole,
} from "../middleware/role";

import {
  getTeacherResults,
} from "../services/resultService";

const results = new Hono<Env>();

results.use(
  "*",
  authMiddleware,
  requireRole("teacher")
);

results.get("/", async (c) => {
  c.header("Cache-Control", "no-store");

  try {
    const data = await getTeacherResults(
      c.env
    );

    return c.json({
      success: true,
      results: data,
    });
  } catch (error) {
    console.error(
      "Teacher results failed:",
      error
    );

    return c.json({
      success: false,
      message: "Unable to load results.",
    }, 500);
  }
});

export default results;
