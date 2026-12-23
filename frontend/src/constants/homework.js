export const HOMEWORK_LIMITS = {
  MAX_PHOTOS: 5,

  MAX_ORIGINAL_SIZE: 10 * 1024 * 1024,

  MAX_COMPRESSED_SIZE: 500 * 1024,

  TARGET_SIZE: 200 * 1024,

  RETENTION_DAYS: 90,
};

export const HOMEWORK_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const HOMEWORK_ACCEPT = HOMEWORK_IMAGE_TYPES.join(",");
