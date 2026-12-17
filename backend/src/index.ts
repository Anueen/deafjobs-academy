import { Hono } from "hono";
import { cors } from "hono/cors";

import type { Env } from "./types/env";
import { authMiddleware } from "./middleware/auth";
import { requireRole } from "./middleware/role";
import {
  createDocument,
  getDocument,
  updateDocument,
  deleteDocument,
} from "./services/firestoreAdmin";
import topics from "./routes/topics";
import { getGoogleAccessToken } from "./services/googleAuth.ts";
import students from "./routes/students";
import questions from "./routes/questions";
import batches from "./routes/batches";
import enrollments from "./routes/enrollments";
const app = new Hono<Env>();

app.use(
  "/api/*",
  cors({
    origin: (origin, c) => (origin === c.env.FRONTEND_URL ? origin : undefined),
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  }),
);

// Public API
app.get("/", (c) => {
  return c.json({
    name: "DeafJobs Academy API",
    version: "1.0.0",
    status: "running",
  });
});

app.get("/api/health", (c) => {
  return c.json({
    success: true,
    message: "Backend is working",
  });
});

// Protected API
app.get("/api/auth/me", authMiddleware, requireRole("teacher", "student"), (c) => {
  return c.json({
    success: true,
    user: c.get("profile"),
  });
});

app.get("/api/admin/check", authMiddleware, requireRole("teacher"), (c) => {
  return c.json({
    success: true,
    message: "Teacher access granted",
  });
});
app.route("/api/admin/students", students);
app.get("/api/admin/database-check", authMiddleware, requireRole("teacher"), async (c) => {
  try {
    const token = await getGoogleAccessToken(c.env);

    return c.json({
      success: Boolean(token),
      message: "Google OAuth connected successfully",
    });
  } catch (error) {
    console.error("Google OAuth error:", error);

    return c.json(
      {
        success: false,
        message: "Google OAuth connection failed",
      },
      500,
    );
  }
});

app.route("/api/admin/topics", topics);
app.route("/api/admin/batches", batches);
app.route("/api/admin/enrollments", enrollments);
app.route("/api/admin/questions", questions);
export default app;
