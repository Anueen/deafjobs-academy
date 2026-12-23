import { z } from "zod";

import type { Env } from "../types/env";

import { queryDocuments, commitAtomicWrites } from "./firestoreAdmin";

/* VALIDATION */

export const importTopicSchema = z
  .object({
    levelId: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]{1,100}$/),

    title: z.string().trim().min(2).max(150),

    order: z.number().int().min(1).max(100),

    active: z.boolean(),
  })
  .strict();

export const importTopicsSchema = z
  .object({
    topics: z.array(importTopicSchema).min(1).max(500),
  })
  .strict();

/* TYPES */

type ImportTopic = z.infer<typeof importTopicSchema>;

type ExistingTopic = ImportTopic & {
  id: string;
};

type ExistingLevel = {
  id: string;
  name: string;
  active: boolean;
};

type ImportStatus = "ready" | "duplicate" | "conflict" | "invalid";

type ImportPreviewRow = ImportTopic & {
  index: number;
  status: ImportStatus;
  message: string;
};

/* NORMALIZE TOPIC NAME */

function normalizeTitle(title: string) {
  return title.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

function getTitleKey(levelId: string, title: string) {
  return JSON.stringify([levelId, normalizeTitle(title)]);
}

function getOrderKey(levelId: string, order: number) {
  return JSON.stringify([levelId, order]);
}

/* DETERMINISTIC TOPIC ID */

async function createImportTopicId(topic: ImportTopic) {
  const value = getTitleKey(topic.levelId, topic.title);

  const bytes = new TextEncoder().encode(value);

  const digest = await crypto.subtle.digest("SHA-256", bytes);

  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return `topic-${hash}`;
}

/* PREVIEW IMPORT */

export async function previewTopicImport(env: Env["Bindings"], importedTopics: ImportTopic[]) {
  const [levels, existingTopics] = await Promise.all([
    queryDocuments<ExistingLevel>(env, {
      from: [{ collectionId: "levels" }],
    }),

    queryDocuments<ExistingTopic>(env, {
      from: [{ collectionId: "topics" }],
    }),
  ]);

  const levelIds = new Set(levels.map((level) => level.id));

  const existingTitles = new Set<string>();
  const existingOrders = new Set<string>();

  for (const topic of existingTopics) {
    existingTitles.add(getTitleKey(topic.levelId, topic.title));

    if (topic.active === true) {
      existingOrders.add(getOrderKey(topic.levelId, topic.order));
    }
  }

  const rows: ImportPreviewRow[] = [];

  for (let index = 0; index < importedTopics.length; index++) {
    const topic = importedTopics[index];

    const titleKey = getTitleKey(topic.levelId, topic.title);

    const orderKey = getOrderKey(topic.levelId, topic.order);

    let status: ImportStatus = "ready";
    let message = "Ready to import.";

    if (!levelIds.has(topic.levelId)) {
      status = "invalid";
      message = "Level does not exist.";
    } else if (existingTitles.has(titleKey)) {
      status = "duplicate";
      message = "Topic already exists.";
    } else if (topic.active && existingOrders.has(orderKey)) {
      status = "conflict";
      message = "Another active topic uses this order.";
    }

    rows.push({
      ...topic,
      index,
      status,
      message,
    });

    if (status === "ready") {
      existingTitles.add(titleKey);

      if (topic.active) {
        existingOrders.add(orderKey);
      }
    }
  }

  const ready = rows.filter((row) => row.status === "ready").length;

  const duplicates = rows.filter((row) => row.status === "duplicate").length;

  const conflicts = rows.filter((row) => row.status === "conflict").length;

  const invalid = rows.filter((row) => row.status === "invalid").length;

  return {
    total: rows.length,
    ready,
    duplicates,
    conflicts,
    invalid,
    rows,
  };
}

/* EXECUTE IMPORT */

export async function executeTopicImport(env: Env["Bindings"], importedTopics: ImportTopic[]) {
  // Revalidate against the latest database state.

  const preview = await previewTopicImport(env, importedTopics);

  const readyTopics = preview.rows.filter((row) => row.status === "ready");

  if (preview.conflicts > 0 || preview.invalid > 0) {
    return {
      success: false as const,
      message: "Resolve invalid rows and order conflicts before importing.",
      ...preview,
      created: 0,
    };
  }

  if (!readyTopics.length) {
    return {
      success: true as const,
      message: "No new topics to import.",
      ...preview,
      created: 0,
      skipped: preview.duplicates,
    };
  }

  // Keep all writes inside one supported
  // atomic Firestore commit.

  if (readyTopics.length > 400) {
    return {
      success: false as const,
      message: "Import a maximum of 400 new topics at a time.",
      ...preview,
      created: 0,
    };
  }

  const operations = await Promise.all(
    readyTopics.map(async (topic) => ({
      collection: "topics",

      id: await createImportTopicId(topic),

      data: {
        levelId: topic.levelId,
        title: topic.title,
        order: topic.order,
        active: topic.active,
      },

      exists: false,
    })),
  );

  await commitAtomicWrites(env, operations);

  return {
    success: true as const,
    message: "Topics imported successfully.",
    ...preview,
    created: readyTopics.length,
    skipped: preview.duplicates,
  };
}
