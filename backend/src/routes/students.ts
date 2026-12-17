import { Hono } from "hono";
import { z } from "zod";

import type { Env } from "../types/env";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";

import { createStudentAccount, deleteAuthAccount } from "../services/firebaseAuthAdmin";

import { createDocument, getDocument, FirestoreError } from "../services/firestoreAdmin";
import { updateAccountStatus } from "../services/firebaseAuthAdmin";
import { updateDocument } from "../services/firestoreAdmin";
import { updateAccountPassword } from "../services/firebaseAuthAdmin";
const students = new Hono<Env>();

students.use("*", authMiddleware, requireRole("teacher"));
type LevelDocument = {
  fields?: {
    active?: {
      booleanValue?: boolean;
    };
  };
};
const studentSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(128),
    levelId: z.enum(["level-1", "level-2", "level-3"]),
  })
  .strict();

// CREATE STUDENT
students.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  const result = studentSchema.safeParse(body);

  if (!result.success) {
    return c.json(
      {
        success: false,
        message: "Invalid student details",
      },
      400,
    );
  }

  const { name, email, password, levelId } = result.data;

  let uid: string | null = null;

  try {
    // Verify level exists
    const level = await getDocument<LevelDocument>(c.env, "levels", levelId);
    if (level.fields?.active?.booleanValue !== true) {
      return c.json(
        {
          success: false,
          message: "Selected level is inactive",
        },
        400,
      );
    }

    // Create Firebase Authentication account
    const account = await createStudentAccount(c.env, {
      email: email.toLowerCase(),
      password,
      displayName: name,
    });

    uid = account.localId;

    // Generate student ID
    const studentId = `DJA-${crypto.randomUUID()}`;

    const now = new Date();

    // Create Firestore profile
    await createDocument(
      c.env,
      "users",
      {
        name,
        email: email.toLowerCase(),
        role: "student",
        studentId,
        levelId,
        active: true,
        createdAt: now,
        updatedAt: now,
      },
      uid,
    );

    return c.json(
      {
        success: true,
        message: "Student created successfully",
        student: {
          uid,
          studentId,
          name,
          email: email.toLowerCase(),
          levelId,
          active: true,
        },
      },
      201,
    );
  } catch (error) {
    // Attempt to clean up Auth account if profile creation failed
    if (uid) {
      try {
        await deleteAuthAccount(c.env, uid);
      } catch {
        console.error("Student account cleanup failed", uid);
      }
    }

    if (!uid && error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Selected level does not exist",
        },
        400,
      );
    }

    console.error("Student creation failed");

    return c.json(
      {
        success: false,
        message: "Failed to create student account",
      },
      500,
    );
  }
});
type StudentDocument = {
  fields?: {
    role?: { stringValue?: string };
    active?: { booleanValue?: boolean };
  };
};

const studentIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);

const updateStudentSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    levelId: z.enum(["level-1", "level-2", "level-3"]),
  })
  .strict();

// UPDATE STUDENT
students.patch("/:id", async (c) => {
  const id = studentIdSchema.safeParse(c.req.param("id"));

  const body = await c.req.json().catch(() => null);
  const result = updateStudentSchema.safeParse(body);

  if (!id.success || !result.success) {
    return c.json(
      {
        success: false,
        message: "Invalid student details",
      },
      400,
    );
  }

  try {
    const student = await getDocument<StudentDocument>(c.env, "users", id.data);

    if (student.fields?.role?.stringValue !== "student") {
      return c.json(
        {
          success: false,
          message: "Student not found",
        },
        404,
      );
    }

    const level = await getDocument<LevelDocument>(c.env, "levels", result.data.levelId);

    if (level.fields?.active?.booleanValue !== true) {
      return c.json(
        {
          success: false,
          message: "Selected level is inactive",
        },
        400,
      );
    }

    await updateDocument(c.env, "users", id.data, {
      ...result.data,
      updatedAt: new Date(),
    });

    return c.json({
      success: true,
      message: "Student updated successfully",
    });
  } catch (error) {
    console.error("Update student failed", error);

    return c.json(
      {
        success: false,
        message: "Failed to update student",
      },
      500,
    );
  }
});

// ENABLE / DISABLE STUDENT
students.patch("/:id/status", async (c) => {
  const id = studentIdSchema.safeParse(c.req.param("id"));

  const body = await c.req.json().catch(() => null);

  const result = z
    .object({
      active: z.boolean(),
    })
    .strict()
    .safeParse(body);

  if (!id.success || !result.success) {
    return c.json(
      {
        success: false,
        message: "Invalid student status",
      },
      400,
    );
  }

  try {
    const student = await getDocument<StudentDocument>(c.env, "users", id.data);

    if (student.fields?.role?.stringValue !== "student") {
      return c.json(
        {
          success: false,
          message: "Student not found",
        },
        404,
      );
    }

    const { active } = result.data;

    if (active) {
      // Enable authentication before granting app access
      await updateAccountStatus(c.env, id.data, false);

      await updateDocument(c.env, "users", id.data, {
        active: true,
        updatedAt: new Date(),
      });
    } else {
      await updateDocument(c.env, "users", id.data, {
        active: false,
        sessionRevokedAt: Math.floor(Date.now() / 1000),
        updatedAt: new Date(),
      });

      await updateAccountStatus(c.env, id.data, true);
    }

    return c.json({
      success: true,
      message: active ? "Student enabled successfully" : "Student disabled successfully",
    });
  } catch (error) {
    console.error("Student status update failed", error);

    return c.json(
      {
        success: false,
        message: "Status update incomplete. Please retry.",
      },
      500,
    );
  }
});
const passwordSchema = z
  .object({
    password: z.string().min(8).max(128),
  })
  .strict();

// CHANGE STUDENT PASSWORD
students.patch("/:id/password", async (c) => {
  const id = studentIdSchema.safeParse(c.req.param("id"));

  const body = await c.req.json().catch(() => null);
  const result = passwordSchema.safeParse(body);

  if (!id.success || !result.success) {
    return c.json(
      {
        success: false,
        message: "Invalid student ID or password",
      },
      400,
    );
  }

  try {
    const student = await getDocument<StudentDocument>(c.env, "users", id.data);

    if (student.fields?.role?.stringValue !== "student") {
      return c.json(
        {
          success: false,
          message: "Student not found",
        },
        404,
      );
    }

    await updateAccountPassword(c.env, id.data, result.data.password);
    await updateDocument(c.env, "users", id.data, {
      sessionRevokedAt: Math.floor(Date.now() / 1000),
      updatedAt: new Date(),
    });
    return c.json({
      success: true,
      message: "Student password changed successfully",
    });
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Student not found",
        },
        404,
      );
    }

    console.error("Student password update failed");

    return c.json(
      {
        success: false,
        message: "Unable to change student password",
      },
      500,
    );
  }
});
export default students;
