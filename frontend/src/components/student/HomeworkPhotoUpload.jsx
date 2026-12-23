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
  PencilLine,
  ChevronRight,
  Lightbulb,
} from "lucide-react";

import { HOMEWORK_LIMITS, HOMEWORK_ACCEPT } from "../../constants/homework";

import useHomeworkPhotos from "../../hooks/useHomeworkPhotos";

import HomeworkPhotoPreview from "./HomeworkPhotoPreview";

const STEPS = [
  {
    label: "Write",
    icon: PencilLine,
  },
  {
    label: "Take Photos",
    icon: Camera,
  },
  {
    label: "Submit",
    icon: Send,
  },
];

export default function HomeworkPhotoUpload({ assessment, onSubmit }) {
  const cameraRef = useRef(null);
  const galleryRef = useRef(null);
  const submittingRef = useRef(false);

  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const { photos, processing, error, addPhotos, removePhoto, clearPhotos } = useHomeworkPhotos();

  const maxPhotos = HOMEWORK_LIMITS.MAX_PHOTOS;

  const available = assessment.availability === "available";

  const disabled = processing || submitting || !available;

  const canAdd = photos.length < maxPhotos && !disabled;

  const totalSize = photos.reduce((total, photo) => total + photo.size, 0);

  const progress = maxPhotos ? Math.min(100, (photos.length / maxPhotos) * 100) : 0;

  const canSubmit = !disabled && photos.length > 0 && typeof onSubmit === "function";

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);

    event.target.value = "";

    if (!disabled) {
      setSubmitError("");
      await addPhotos(files);
    }
  };

  const handleSubmit = async () => {
    if (!canSubmit || submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError("");

    try {
      await onSubmit(photos.map((photo) => photo.file));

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
    <section aria-busy={processing || submitting} className="space-y-5">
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

      {/* VISUAL STEPS */}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          {STEPS.map((step, index) => {
            const Icon = step.icon;

            return (
              <div key={step.label} className="flex flex-1 items-start gap-1">
                <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600 sm:size-14">
                    <Icon size={24} />
                  </div>

                  <p className="mt-2 text-xs font-semibold text-orange-600">Step {index + 1}</p>

                  <p className="mt-1 text-xs font-bold text-slate-800 sm:text-sm">{step.label}</p>
                </div>

                {index < STEPS.length - 1 && (
                  <ChevronRight size={18} className="mt-4 shrink-0 text-slate-300" />
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-4 border-t border-slate-100 pt-4 text-center text-sm leading-relaxed text-slate-500">
          Write your answers in your notebook. Take clear photos of every page.
        </p>
      </div>

      {/* CAMERA AND GALLERY */}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">Add Notebook Photos</h2>

        <p className="mt-1 text-sm text-slate-500">Upload up to {maxPhotos} photos.</p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!canAdd}
            onClick={() => cameraRef.current?.click()}
            className="group flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-orange-200 bg-orange-50 p-3 text-orange-700 transition-colors hover:border-orange-400 hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-40 sm:p-5"
          >
            <div className="flex size-14 items-center justify-center rounded-2xl bg-orange-100">
              <Camera size={30} />
            </div>

            <span className="font-bold">Take Photo</span>

            <span className="text-xs">Open camera</span>
          </button>

          <button
            type="button"
            disabled={!canAdd}
            onClick={() => galleryRef.current?.click()}
            className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-blue-200 bg-blue-50 p-3 text-blue-700 transition-colors hover:border-blue-400 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40 sm:p-5"
          >
            <div className="flex size-14 items-center justify-center rounded-2xl bg-blue-100">
              <Images size={30} />
            </div>

            <span className="font-bold">Gallery</span>

            <span className="text-xs">Choose photos</span>
          </button>
        </div>

        {processing && (
          <div
            role="status"
            className="mt-4 flex items-center gap-3 rounded-xl bg-orange-50 p-4 text-sm font-medium text-orange-700"
          >
            <LoaderCircle size={22} className="shrink-0 animate-spin" />
            Preparing your photos...
          </div>
        )}

        {photos.length >= maxPhotos && (
          <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            Maximum photo limit reached. Remove a photo to add another.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={20} className="shrink-0" />

            {error}
          </div>
        )}
      </div>

      {/* SELECTED PHOTOS */}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">Your Photos</h2>

          <span className="rounded-lg bg-orange-100 px-3 py-1.5 text-sm font-bold text-orange-700">
            {photos.length} / {maxPhotos}
          </span>
        </div>

        {/* PHOTO CAPACITY */}

        <div
          role="progressbar"
          aria-label="Photos selected"
          aria-valuemin={0}
          aria-valuemax={maxPhotos}
          aria-valuenow={photos.length}
          className="mt-4 h-2 overflow-hidden rounded-full bg-orange-100"
        >
          <div
            className="h-full rounded-full bg-orange-500 transition-all motion-reduce:transition-none"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>

        {/* EMPTY STATE */}

        {!photos.length ? (
          <div className="mt-5 flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-7 text-center sm:p-10">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-white text-slate-400">
              <ImagePlus size={34} />
            </div>

            <p className="mt-4 font-bold text-slate-700">No photos added yet</p>

            <p className="mt-2 text-sm text-slate-500">Use Camera or Gallery to add photos.</p>
          </div>
        ) : (
          <>
            {/* PHOTO GRID */}

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((photo, index) => (
                <article
                  key={photo.id}
                  className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white"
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
                      className="aspect-3/4 w-full bg-slate-100 object-contain"
                    />

                    <span className="absolute top-2 left-2 rounded-lg bg-white/95 px-2 py-1 text-xs font-bold text-orange-700 shadow-sm">
                      Page {index + 1}
                    </span>

                    <span className="absolute right-2 bottom-2 rounded-lg bg-slate-900/70 p-2 text-white">
                      <Maximize2 size={16} />
                    </span>
                  </button>

                  <div className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-700 sm:text-sm">
                        Photo {index + 1}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {Math.ceil(photo.size / 1024)} KB
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={processing || submitting}
                      aria-label={`Remove photo ${index + 1}`}
                      onClick={() => removePhoto(photo.id)}
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-40"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* PHOTO SUMMARY */}

            <div className="mt-5 flex items-start gap-3 rounded-xl bg-green-50 p-4">
              <CheckCircle2 size={23} className="shrink-0 text-green-600" />

              <div>
                <p className="text-sm font-bold text-green-800">
                  {photos.length} {photos.length === 1 ? "photo" : "photos"} ready to submit
                </p>

                <p className="mt-1 text-xs text-green-700">
                  Total size: {Math.ceil(totalSize / 1024)} KB
                </p>
              </div>
            </div>

            <p className="mt-3 text-center text-xs text-slate-500">
              Tap any photo to check your handwriting.
            </p>
          </>
        )}
      </div>

      {/* SUBMISSION TIPS */}

      <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Lightbulb size={25} className="shrink-0 text-amber-600" />

          <div>
            <h3 className="font-bold text-amber-900">Before submitting</h3>

            <div className="mt-3 space-y-2">
              {[
                "Make sure your handwriting is clear.",
                "Check that every page is visible.",
                "Keep your original notebook or photos.",
              ].map((tip) => (
                <div key={tip} className="flex items-start gap-2 text-sm text-amber-800">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0" />

                  {tip}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SUBMISSION ERROR */}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={22} className="shrink-0" />

          <div>
            <p className="font-bold">Submission failed</p>

            <p className="mt-1">{submitError}</p>
          </div>
        </div>
      )}

      {typeof onSubmit !== "function" && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
          Upload service is not connected.
        </p>
      )}

      {/* SUBMIT ACTION */}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <button
          type="button"
          disabled={!canSubmit}
          onClick={handleSubmit}
          className="flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-orange-600 px-4 py-4 font-bold text-white transition-colors hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          {submitting ? <LoaderCircle size={22} className="animate-spin" /> : <Send size={21} />}

          {submitting
            ? "Submitting..."
            : photos.length
              ? `Submit Homework (${photos.length})`
              : "Submit Homework"}
        </button>

        <p role="status" className="mt-3 text-center text-xs text-slate-500">
          {submitting
            ? "Uploading your photos. Please wait."
            : photos.length
              ? "Check all photos before submitting."
              : "Add at least one photo to submit."}
        </p>
      </div>

      {/* PHOTO PREVIEW */}

      {preview && <HomeworkPhotoPreview photo={preview} onClose={() => setPreview(null)} />}
    </section>
  );
}
