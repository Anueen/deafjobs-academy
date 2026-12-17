import { useState } from "react";

import {
  ImageIcon,
  ImageOff,
  X,
} from "lucide-react";

const PictureFields = ({ imageUrl, onChange }) => {
  const [imageError, setImageError] = useState(false);

  const isValidUrl = (value) => {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  };

  const validUrl = isValidUrl(imageUrl);

  const handleChange = (value) => {
    setImageError(false);

    onChange({
      imageUrl: value || null,
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h4 className="font-semibold text-slate-900">
          Question Picture
        </h4>

        <p className="mt-1 text-xs text-slate-500">
          Enter a direct HTTPS image URL.
        </p>
      </div>

      <label className="block text-sm font-medium text-slate-700">
        Image URL *

        <div className="mt-2 flex items-center gap-2">
          <input
            type="url"
            required
            maxLength={2048}
            value={imageUrl || ""}
            onChange={(e) =>
              handleChange(e.target.value)
            }
            placeholder="https://example.com/image.webp"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
          />

          {imageUrl && (
            <button
              type="button"
              onClick={() => handleChange("")}
              aria-label="Remove picture"
              className="rounded-xl border border-slate-200 p-3 text-slate-500 hover:bg-red-50 hover:text-red-600"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </label>

      {imageUrl && !validUrl && (
        <p className="text-sm text-red-600">
          Please enter a valid HTTPS image URL.
        </p>
      )}

      <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
        {validUrl && !imageError ? (
          <img
            key={imageUrl}
            src={imageUrl}
            alt="Question illustration"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="max-h-72 w-full rounded-xl object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-3 text-center text-slate-400">
            {imageError ? (
              <ImageOff size={40} />
            ) : (
              <ImageIcon size={40} />
            )}

            <p className="text-sm">
              {imageError
                ? "Unable to load this image."
                : "Question picture will appear here."}
            </p>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Direct image upload will be connected when storage
        is configured.
      </p>
    </div>
  );
};

export default PictureFields;
