import type { Env } from "../types/env";
import { HOMEWORK_LIMITS } from "../constants/homework";

export async function uploadHomeworkPhoto(
  env: Env["Bindings"],
  key: string,
  file: File
) {
  if (file.type !== HOMEWORK_LIMITS.CONTENT_TYPE) {
    throw new Error("Only JPEG photos are allowed.");
  }

  if (
    file.size === 0 ||
    file.size > HOMEWORK_LIMITS.MAX_PHOTO_SIZE
  ) {
    throw new Error("Invalid photo size.");
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Basic JPEG signature validation
  if (
    bytes.length < 4 ||
    bytes[0] !== 0xff ||
    bytes[1] !== 0xd8 ||
    bytes[2] !== 0xff
  ) {
    throw new Error("Invalid JPEG photo.");
  }

  await env.HOMEWORK_BUCKET.put(key, buffer, {
    httpMetadata: {
      contentType: "image/jpeg",
      cacheControl: "private, no-store",
    },
  });

  return {
    key,
    size: file.size,
    contentType: "image/jpeg",
  };
}

export async function getHomeworkPhoto(
  env: Env["Bindings"],
  key: string
) {
  return env.HOMEWORK_BUCKET.get(key);
}

export async function deleteHomeworkPhotos(
  env: Env["Bindings"],
  keys: string[]
) {
  if (!keys.length) return;

  await env.HOMEWORK_BUCKET.delete(keys);
}

export async function checkHomeworkStorage(
  env: Env["Bindings"]
) {
  await env.HOMEWORK_BUCKET.list({
    limit: 1,
  });

  return {
    connected: true,
  };
}
