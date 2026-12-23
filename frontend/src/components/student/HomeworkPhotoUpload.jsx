import { useRef, useState } from "react";

import {
  Camera,
  Images,
  Trash2,
  LoaderCircle,
  AlertCircle,
  ImagePlus,
  Maximize2,
  Send,
  CheckCircle2,
  Info,
} from "lucide-react";

import { HOMEWORK_LIMITS, HOMEWORK_ACCEPT } from "../../constants/homework";

import useHomeworkPhotos from "../../hooks/useHomeworkPhotos";

import HomeworkPhotoPreview from "./HomeworkPhotoPreview";

export default function HomeworkPhotoUpload({ assessment, onSubmit }) {
  const cameraRef = useRef(null);
  const galleryRef = useRef(null);
  const submittingRef = useRef(false);

  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const { photos, processing, error, addPhotos, removePhoto, clearPhotos } = useHomeworkPhotos();

  const maxPhotos = HOMEWORK_LIMITS.MAX_PHOTOS;

  const available = assessment.availability === "available" && assessment.canStart === true;

  const disabled = processing || submitting || !available;

  const canAdd = photos.length < maxPhotos && !disabled;

  const totalSize = photos.reduce((total, photo) => total + photo.size, 0);

  const canSubmit = !disabled && photos.length > 0 && typeof onSubmit === "function";

  /* SELECT PHOTOS */

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);

    event.target.value = "";

    if (disabled || submittingRef.current || !files.length) {
      return;
    }

    setSubmitError("");

    await addPhotos(files);
  };

  /* SUBMIT HOMEWORK */

  const handleSubmit = async () => {
    if (!canSubmit || submittingRef.current) {
      return;
    }

    submittingRef.current = true;

    setSubmitting(true);
    setSubmitError("");

    try {
      await onSubmit(photos.map((photo) => photo.file));

      setPreview(null);
      clearPhotos();
    } catch (error) {
      setSubmitError(
        error.response?.data?.message || error.message || "Unable to submit homework.",
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <section aria-busy={processing || submitting} className="min-w-0 space-y-4">
      {/* HIDDEN FILE INPUTS */}

      <input
        ref={cameraRef}
        type="file"
        accept={HOMEWORK_ACCEPT}
        capture="environment"
        onChange={handleFiles}
        disabled={!canAdd}
        className="hidden"
      />

      <input
        ref={galleryRef}
        type="file"
        accept={HOMEWORK_ACCEPT}
        multiple
        onChange={handleFiles}
        disabled={!canAdd}
        className="hidden"
      />

      {/* CAMERA AND GALLERY */}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={!canAdd}
          onClick={() => cameraRef.current?.click()}
          className="flex min-h-14 items-center
            justify-center gap-2 rounded-xl
            border border-orange-200
            bg-orange-50 px-3 py-3
            text-sm font-semibold text-orange-700
            transition-colors hover:bg-orange-100
            disabled:cursor-not-allowed
            disabled:opacity-50"
        >
          <Camera size={21} className="shrink-0" />
          Take Photo
        </button>

        <button
          type="button"
          disabled={!canAdd}
          onClick={() => galleryRef.current?.click()}
          className="flex min-h-14 items-center
            justify-center gap-2 rounded-xl
            border border-blue-200
            bg-blue-50 px-3 py-3
            text-sm font-semibold text-blue-700
            transition-colors hover:bg-blue-100
            disabled:cursor-not-allowed
            disabled:opacity-50"
        >
          <Images size={21} className="shrink-0" />
          Gallery
        </button>
      </div>

      {/* PROCESSING */}

      {processing && (
        <div
          role="status"
          className="flex items-center gap-2
            rounded-lg bg-orange-50 px-3 py-2.5
            text-xs font-medium text-orange-700"
        >
          <LoaderCircle size={18} className="shrink-0 animate-spin" />
          Preparing your photos...
        </div>
      )}

      {/* PHOTO ERROR */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2
            rounded-lg bg-red-50 p-3
            text-sm text-red-700"
        >
          <AlertCircle size={18} className="shrink-0" />

          <p className="min-w-0 break-words">{error}</p>
        </div>
      )}

      {/* SELECTED PHOTOS */}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-800">Your Photos</h3>

          <span className="rounded-md bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">
            {photos.length}/{maxPhotos} photos
          </span>
        </div>

        {!photos.length ? (
          /* COMPACT EMPTY STATE */

          <div
            className="flex min-h-24 flex-col
              items-center justify-center gap-2
              rounded-xl border border-dashed
              border-slate-300 bg-slate-50 p-4
              text-center"
          >
            <ImagePlus size={25} className="text-slate-400" />

            <p className="text-xs font-medium text-slate-600">No photos added yet</p>

            <p className="text-xs text-slate-400">Add up to {maxPhotos} notebook photos.</p>
          </div>
        ) : (
          /* COMPACT PHOTO GRID */

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {photos.map((photo, index) => (
              <article
                key={photo.id}
                className="min-w-0 overflow-hidden
                  rounded-xl border border-slate-200
                  bg-white"
              >
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setPreview(photo)}
                  aria-label={`Preview page ${index + 1}`}
                  className="relative block w-full"
                >
                  <img
                    src={photo.preview}
                    alt={`Notebook page ${index + 1}`}
                    className="h-32 w-full bg-slate-100 object-contain sm:h-36"
                  />

                  <span
                    className="absolute bottom-2
                      right-2 rounded-md
                      bg-slate-900/70 p-1.5
                      text-white"
                  >
                    <Maximize2 size={13} />
                  </span>
                </button>

                <div className="flex items-center justify-between gap-2 p-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-700">Page {index + 1}</p>

                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {Math.ceil(photo.size / 1024)} KB
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={processing || submitting}
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => {
                      if (preview?.id === photo.id) {
                        setPreview(null);
                      }

                      removePhoto(photo.id);
                    }}
                    className="flex size-9 shrink-0
                      items-center justify-center
                      rounded-lg bg-red-50
                      text-red-600 hover:bg-red-100
                      disabled:opacity-40"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* PHOTO SUMMARY */}

      {photos.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-green-50 px-3 py-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-green-700">
            <CheckCircle2 size={17} className="shrink-0" />
            {photos.length} {photos.length === 1 ? "photo" : "photos"} ready
          </div>

          <span className="text-xs text-green-700">{Math.ceil(totalSize / 1024)} KB</span>
        </div>
      )}

      {/* PHOTO LIMIT */}

      {photos.length >= maxPhotos && (
        <p className="text-xs text-amber-700">
          Photo limit reached. Remove a photo to add another.
        </p>
      )}

      {/* SIMPLE SUBMISSION TIP */}

      <div className="flex items-start gap-2 text-xs leading-5 text-slate-500">
        <Info size={16} className="mt-0.5 shrink-0" />

        <p>
          Make sure your handwriting and every page are clearly visible.
          {photos.length > 0 && " Tap a photo to preview it."}
        </p>
      </div>

      {/* SUBMISSION ERROR */}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2
            rounded-xl border border-red-200
            bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={20} className="shrink-0" />

          <div className="min-w-0">
            <p className="font-semibold">Submission failed</p>

            <p className="mt-1 break-words text-xs leading-5">{submitError}</p>
          </div>
        </div>
      )}

      {typeof onSubmit !== "function" && (
        <p role="alert" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
          Upload service is not connected.
        </p>
      )}

      {/* SUBMIT BUTTON */}

      <div className="space-y-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          disabled={!canSubmit}
          onClick={handleSubmit}
          className="flex min-h-12 w-full
            items-center justify-center gap-2
            rounded-xl bg-orange-600 px-4 py-3
            text-sm font-bold text-white
            transition-colors hover:bg-orange-700
            disabled:cursor-not-allowed
            disabled:bg-slate-200
            disabled:text-slate-500"
        >
          {submitting ? <LoaderCircle size={20} className="animate-spin" /> : <Send size={19} />}

          {submitting
            ? "Submitting..."
            : photos.length
              ? `Submit Homework (${photos.length})`
              : "Submit Homework"}
        </button>

        <p role="status" className="text-center text-xs text-slate-500">
          {submitting
            ? "Uploading your photos. Please wait."
            : !available
              ? "Submission is currently unavailable."
              : processing
                ? "Preparing photos..."
                : photos.length
                  ? "Check your photos before submitting."
                  : "Add at least one photo to submit."}
        </p>
      </div>

      {/* FULL-SIZE PHOTO PREVIEW */}

      {preview && <HomeworkPhotoPreview photo={preview} onClose={() => setPreview(null)} />}
    </section>
  );
}
