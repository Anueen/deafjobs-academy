import { Hono } from "hono";
import { z } from "zod";

import type { Env } from "../types/env";

import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";

import {
  getDocument,
  createDocument,
  updateDocument,
  FirestoreError,
} from "../services/firestoreAdmin";

const enrollments = new Hono<Env>();

enrollments.use("*", authMiddleware, requireRole("teacher"));

type FirestoreDocument = {
  fields?: Record<
    string,
    {
      stringValue?: string;
      booleanValue?: boolean;
    }
  >;
};

const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);

const enrollmentSchema = z
  .object({
    studentUid: idSchema,
    batchId: idSchema,
  })
  .strict();

// ENROLL STUDENT
enrollments.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  const result = enrollmentSchema.safeParse(body);

  if (!result.success) {
    return c.json(
      {
        success: false,
        message: "Invalid enrollment details",
      },
      400,
    );
  }

  const { studentUid, batchId } = result.data;

  try {
    const [student, batch] = await Promise.all([
      getDocument<FirestoreDocument>(c.env, "users", studentUid),
      getDocument<FirestoreDocument>(c.env, "batches", batchId),
    ]);

    const studentFields = student.fields ?? {};
    const batchFields = batch.fields ?? {};

    if (
      studentFields.role?.stringValue !== "student" ||
      studentFields.active?.booleanValue !== true
    ) {
      return c.json(
        {
          success: false,
          message: "Invalid or inactive student",
        },
        400,
      );
    }

    const batchStatus = batchFields.status?.stringValue;

    if (batchStatus !== "upcoming" && batchStatus !== "active") {
      return c.json(
        {
          success: false,
          message: "This batch is not accepting students",
        },
        400,
      );
    }

    const levelId = batchFields.levelId?.stringValue;

    if (!levelId || !["level-1", "level-2", "level-3"].includes(levelId)) {
      return c.json(
        {
          success: false,
          message: "Invalid batch level",
        },
        400,
      );
    }

    // Unique enrollment ID
    const key = JSON.stringify([batchId, studentUid]);

    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));

    const enrollmentId = Array.from(new Uint8Array(hash), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");

    const now = new Date();

    await createDocument(
      c.env,
      "enrollments",
      {
        studentUid,
        batchId,
        levelId,
        status: "enrolled",
        enrolledBy: c.get("uid"),
        enrolledAt: now,
        updatedAt: now,
      },
      enrollmentId,
    );

    return c.json(
      {
        success: true,
        message: "Student enrolled successfully",
        enrollmentId,
      },
      201,
    );
  } catch (error) {
    if (error instanceof FirestoreError) {
      if (error.status === 409) {
        return c.json(
          {
            success: false,
            message: "Student already enrolled in this batch",
          },
          409,
        );
      }

      if (error.status === 404) {
        return c.json(
          {
            success: false,
            message: "Student or batch not found",
          },
          404,
        );
      }
    }

    console.error("Enrollment failed");

    return c.json(
      {
        success: false,
        message: "Unable to enroll student",
      },
      500,
    );
  }
});

// UPDATE ENROLLMENT STATUS
enrollments.patch("/:id/status", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));

  const body = await c.req.json().catch(() => null);

  const result = z
    .object({
      status: z.enum(["enrolled", "completed", "withdrawn"]),
    })
    .strict()
    .safeParse(body);

  if (!id.success || !result.success) {
    return c.json(
      {
        success: false,
        message: "Invalid enrollment status",
      },
      400,
    );
  }

  try {
    const enrollment = await getDocument<FirestoreDocument>(c.env, "enrollments", id.data);

    // VALIDATE ENROLLMENT RESTORATION
    if (result.data.status === "enrolled") {
      const batchId = enrollment.fields?.batchId?.stringValue;

      const studentUid = enrollment.fields?.studentUid?.stringValue;

      if (!batchId || !studentUid) {
        return c.json(
          {
            success: false,
            message: "Invalid enrollment record",
          },
          400,
        );
      }

      const [batch, student] = await Promise.all([
        getDocument<FirestoreDocument>(c.env, "batches", batchId),
        getDocument<FirestoreDocument>(c.env, "users", studentUid),
      ]);

      const batchStatus = batch.fields?.status?.stringValue;

      if (batchStatus !== "active" && batchStatus !== "upcoming") {
        return c.json(
          {
            success: false,
            message: "Cannot restore enrollment in this batch",
          },
          400,
        );
      }

      if (
        student.fields?.role?.stringValue !== "student" ||
        student.fields?.active?.booleanValue !== true
      ) {
        return c.json(
          {
            success: false,
            message: "Student account is inactive or invalid",
          },
          400,
        );
      }
    }

    await updateDocument(c.env, "enrollments", id.data, {
      status: result.data.status,
      updatedAt: new Date(),
    });

    return c.json({
      success: true,
      message: "Enrollment status updated",
    });
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Enrollment or related record not found",
        },
        404,
      );
    }

    console.error("Enrollment status update failed");

    return c.json(
      {
        success: false,
        message: "Unable to update enrollment",
      },
      500,
    );
  }
});

export default enrollments;
