import { Hono } from "hono";
import { z } from "zod";

import type { Env } from "../types/env";
import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";

import { createDocument, getDocument, updateDocument } from "../services/firestoreAdmin";
import { levelOneTopics } from "../constants/syllabus";
import { FirestoreError } from "../services/firestoreAdmin";
const topics = new Hono<Env>();

topics.use("*", authMiddleware, requireRole("teacher"));

const topicSchema = z
  .object({
    levelId: z.enum(["level-1", "level-2", "level-3"]),
    title: z.string().trim().min(2).max(150),
    order: z.number().int().min(1).max(100),
    active: z.boolean().default(true),
  })
  .strict();

const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);

// CREATE TOPIC
topics.post("/", async (c) => {
  try {
    const body = await c.req.json().catch(() => null);
    const result = topicSchema.safeParse(body);

    if (!result.success) {
      return c.json(
        {
          success: false,
          message: "Invalid topic data",
          errors: result.error.flatten(),
        },
        400,
      );
    }

    await getDocument(c.env, "levels", result.data.levelId);

    const id = crypto.randomUUID();

    await createDocument(c.env, "topics", result.data, id);

    return c.json(
      {
        success: true,
        message: "Topic created successfully",
        id,
      },
      201,
    );
  } catch (error) {
    console.error("Create topic:", error);

    return c.json(
      {
        success: false,
        message: "Failed to create topic",
      },
      500,
    );
  }
});

// UPDATE TOPIC
topics.patch("/:id", async (c) => {
  try {
    const id = idSchema.safeParse(c.req.param("id"));

    const body = await c.req.json().catch(() => null);
    const result = topicSchema
      .extend({
        active: z.boolean(),
      })
      .partial()
      .refine((data) => Object.keys(data).length > 0)
      .safeParse(body);

    if (!id.success || !result.success) {
      return c.json(
        {
          success: false,
          message: "Invalid topic data",
        },
        400,
      );
    }

    if (result.data.levelId) {
      await getDocument(c.env, "levels", result.data.levelId);
    }

    await updateDocument(c.env, "topics", id.data, result.data);

    return c.json({
      success: true,
      message: "Topic updated successfully",
    });
  } catch (error) {
    console.error("Update topic:", error);

    return c.json(
      {
        success: false,
        message: "Failed to update topic",
      },
      500,
    );
  }
});

// DISABLE TOPIC (SOFT DELETE)
topics.delete("/:id", async (c) => {
  try {
    const id = idSchema.safeParse(c.req.param("id"));

    if (!id.success) {
      return c.json(
        {
          success: false,
          message: "Invalid topic ID",
        },
        400,
      );
    }

    await updateDocument(c.env, "topics", id.data, { active: false });

    return c.json({
      success: true,
      message: "Topic disabled successfully",
    });
  } catch (error) {
    console.error("Disable topic:", error);

    return c.json(
      {
        success: false,
        message: "Failed to disable topic",
      },
      500,
    );
  }
});
topics.post("/seed/level-1", async (c) => {
  let created = 0;
  let skipped = 0;

  try {
    await getDocument(c.env, "levels", "level-1");

    for (const [index, title] of levelOneTopics.entries()) {
      const order = index + 1;

      const id = `l1-topic-${String(order).padStart(2, "0")}`;

      try {
        await createDocument(
          c.env,
          "topics",
          {
            levelId: "level-1",
            title,
            order,
            active: true,
          },
          id,
        );

        created++;
      } catch (error) {
        if (error instanceof FirestoreError && error.status === 409) {
          skipped++;
          continue;
        }

        throw error;
      }
    }

    return c.json({
      success: true,
      message: "Level 1 syllabus imported successfully",
      total: levelOneTopics.length,
      created,
      skipped,
    });
  } catch (error) {
    console.error("Syllabus import:", error);

    return c.json(
      {
        success: false,
        message: "Syllabus import failed",
        created,
        skipped,
      },
      500,
    );
  }
});
export default topics;
