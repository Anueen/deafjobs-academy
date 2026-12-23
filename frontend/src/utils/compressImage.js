const MAX_ORIGINAL_SIZE = 10 * 1024 * 1024;
const MAX_COMPRESSED_SIZE = 500 * 1024;
const TARGET_SIZE = 200 * 1024;
const MAX_DIMENSION = 1600;

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function canvasToBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Image compression failed."));
          return;
        }

        resolve(blob);
      },
      "image/jpeg",
      quality,
    );
  });
}

export async function compressImage(file) {
  if (!file || !ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Please select a JPG, PNG or WebP image.");
  }

  if (file.size > MAX_ORIGINAL_SIZE) {
    throw new Error("Photo must be smaller than 10 MB.");
  }

  const imageUrl = URL.createObjectURL(file);

  try {
    const image = new Image();

    await new Promise((resolve, reject) => {
      image.onload = resolve;

      image.onerror = () => reject(new Error("Unable to read this photo."));

      image.src = imageUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));

    const canvas = document.createElement("canvas");

    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));

    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Image processing is unavailable.");
    }

    context.fillStyle = "#ffffff";

    context.fillRect(0, 0, canvas.width, canvas.height);

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let quality = 0.9;

    let blob = await canvasToBlob(canvas, quality);

    while (blob.size > TARGET_SIZE && quality > 0.65) {
      quality = Math.max(0.65, quality - 0.05);

      blob = await canvasToBlob(canvas, quality);
    }

    if (blob.size > MAX_COMPRESSED_SIZE) {
      throw new Error(
        "Photo is too large after compression. Please take a clearer photo of one notebook page.",
      );
    }

    return new File([blob], `${crypto.randomUUID()}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}
