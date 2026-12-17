import { Hono } from "hono";
import { z } from "zod";

import type { Env } from "../types/env";

import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";

import {
  createDocument,
  getDocument,
  updateDocument,
  FirestoreError,
} from "../services/firestoreAdmin";

const batches = new Hono<Env>();

batches.use("*", authMiddleware, requireRole("teacher"));

type LevelDocument = {
  fields?: {
    active?: {
      booleanValue?: boolean;
    };
  };
};

const batchIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);

const batchSchema = z
  .object({
    name: z.string().trim().min(3).max(100),

    levelId: z.enum(["level-1", "level-2", "level-3"]),

    startDate: z.iso.date(),
    endDate: z.iso.date(),

    status: z.enum(["upcoming", "active", "completed"]),
  })
  .strict()
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });

// CREATE BATCH
batches.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);

  const result = batchSchema.safeParse(body);

  if (!result.success) {
    return c.json(
      {
        success: false,
        message: "Invalid batch details",
      },
      400,
    );
  }

  try {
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

    const batchId = crypto.randomUUID();
    const now = new Date();

    await createDocument(
      c.env,
      "batches",
      {
        ...result.data,
        createdBy: c.get("uid"),
        createdAt: now,
        updatedAt: now,
      },
      batchId,
    );

    return c.json(
      {
        success: true,
        message: "Batch created successfully",
        batchId,
      },
      201,
    );
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Selected level does not exist",
        },
        400,
      );
    }

    console.error("Batch creation failed");

    return c.json(
      {
        success: false,
        message: "Failed to create batch",
      },
      500,
    );
  }
});

// UPDATE BATCH STATUS
batches.patch("/:id/status", async (c) => {
  const id = batchIdSchema.safeParse(c.req.param("id"));

  const body = await c.req.json().catch(() => null);

  const result = z
    .object({
      status: z.enum(["upcoming", "active", "completed"]),
    })
    .strict()
    .safeParse(body);

  if (!id.success || !result.success) {
    return c.json(
      {
        success: false,
        message: "Invalid batch status",
      },
      400,
    );
  }

  try {
    await updateDocument(c.env, "batches", id.data, {
      status: result.data.status,
      updatedAt: new Date(),
    });

    return c.json({
      success: true,
      message: "Batch status updated successfully",
    });
  } catch (error) {
    if (error instanceof FirestoreError && [404, 400].includes(error.status)) {
      return c.json(
        {
          success: false,
          message: "Batch not found or update rejected",
        },
        400,
      );
    }

    console.error("Batch status update failed");

    return c.json(
      {
        success: false,
        message: "Failed to update batch status",
      },
      500,
    );
  }
});
// UPDATE BATCH
batches.patch("/:id", async (c) => {
  const id = batchIdSchema.safeParse(c.req.param("id"));
  const body = await c.req.json().catch(() => null);

  const result = z.object({
    name: z.string().trim().min(3).max(100),
    startDate: z.iso.date(),
    endDate: z.iso.date(),
  }).strict().refine(
    (data) => data.endDate >= data.startDate,
    {
      message: "Invalid date range",
      path: ["endDate"],
    }
  ).safeParse(body);

  if (!id.success || !result.success) {
    return c.json({
      success: false,
      message: "Invalid batch details",
    }, 400);
  }

  try {
    await updateDocument(
      c.env,
      "batches",
      id.data,
      {
        ...result.data,
        updatedAt: new Date(),
      }
    );

    return c.json({
      success: true,
      message: "Batch updated successfully",
    });

  } catch (error) {
    if (
      error instanceof FirestoreError &&
      error.status === 404
    ) {
      return c.json({
        success: false,
        message: "Batch not found",
      }, 404);
    }

    return c.json({
      success: false,
      message: "Unable to update batch",
    }, 500);
  }
});
export default batches;
