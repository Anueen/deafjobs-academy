import { Hono } from "hono";
import { cors } from "hono/cors";

import type { Env } from "./types/env";
import { authMiddleware } from "./middleware/auth";
import { requireRole } from "./middleware/role";
import topics from "./routes/topics";
import { getGoogleAccessToken } from "./services/googleAuth.ts";
import students from "./routes/students";
import questions from "./routes/questions";
import assessments from "./routes/assessments";
import batches from "./routes/batches";
import studentAttempts from "./routes/studentAttempts";
import studentAssessments from "./routes/studentAssessments";
import enrollments from "./routes/enrollments";
import { checkHomeworkStorage } from "./services/homeworkStorage";
import submissions from "./routes/submissions.ts";
import studentHomework from "./routes/studentHomework";
import homeworkPhotos from "./routes/homeworkPhotos";
import studentResults from "./routes/studentResults";
import results from "./routes/results";
const app = new Hono<Env>();

app.use(
  "/api/*",
  cors({
    origin: (origin, c) => {
      const allowedOrigins = c.env.FRONTEND_URL.split(",")
        .map((url: string) => url.trim())
        .filter(Boolean);

      return allowedOrigins.includes(origin) ? origin : undefined;
    },
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    maxAge: 86400,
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
app.route("/api/admin/assessments", assessments);
app.route("/api/student/assessments", studentAssessments);
app.route("/api/student/attempts", studentAttempts);
app.get("/api/admin/storage-check", authMiddleware, requireRole("teacher"), async (c) => {
  try {
    const result = await checkHomeworkStorage(c.env);

    return c.json({
      success: true,
      message: "Homework storage connected.",
      ...result,
    });
  } catch {
    return c.json(
      {
        success: false,
        message: "Unable to connect to homework storage.",
      },
      500,
    );
  }
});
app.route("/api/student/homework", studentHomework);
app.route("/api/homework/photos", homeworkPhotos);
app.route("/api/admin/submissions", submissions);
app.route("/api/student/results", studentResults);
app.route("/api/admin/results", results);
export default app;
