import { useEffect, useState } from "react";

import { Images, LoaderCircle, AlertCircle, Maximize2, RefreshCw } from "lucide-react";

import { getHomeworkPhoto } from "../../services/homeworkService";

import HomeworkPhotoPreview from "../student/HomeworkPhotoPreview";

/* INDIVIDUAL PHOTO */

function HomeworkPhoto({ submissionId, index, onPreview }) {
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    let active = true;
    let objectUrl = "";

    async function loadPhoto() {
      setLoading(true);
      setError("");
      setPreview("");

      try {
        const blob = await getHomeworkPhoto(submissionId, index, {
          signal: controller.signal,
        });

        if (!active) return;

        objectUrl = URL.createObjectURL(blob);

        setPreview(objectUrl);
      } catch (error) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setError(error.response?.status === 404 ? "Photo unavailable." : "Unable to load photo.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPhoto();

    return () => {
      active = false;

      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [submissionId, index, retry]);

  return (
    <article className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
      {/* LOADING */}

      {loading ? (
        <div
          role="status"
          className="flex h-28 flex-col items-center justify-center gap-2 bg-slate-50 sm:h-32"
        >
          <LoaderCircle size={21} className="animate-spin text-indigo-600" />

          <span className="text-[11px] text-slate-500">Loading...</span>
        </div>
      ) : error ? (
        /* ERROR */

        <div className="flex h-28 flex-col items-center justify-center gap-1.5 bg-red-50 p-2 text-center text-red-600 sm:h-32">
          <AlertCircle size={20} />

          <p className="text-[11px] leading-4">{error}</p>

          <button
            type="button"
            onClick={() => setRetry((value) => value + 1)}
            className="flex min-h-9 items-center gap-1 rounded-md bg-white px-2.5 py-1.5 text-[11px] font-semibold"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        </div>
      ) : (
        /* PHOTO THUMBNAIL */

        <button
          type="button"
          onClick={() => onPreview({ preview })}
          aria-label={`Enlarge photo ${index + 1}`}
          className="group relative block w-full overflow-hidden"
        >
          <img
            src={preview}
            alt={`Submitted notebook page ${index + 1}`}
            decoding="async"
            className="h-28 w-full bg-slate-100 object-contain transition-transform duration-200 group-hover:scale-105 sm:h-32"
          />

          <span className="absolute right-1.5 bottom-1.5 flex size-7 items-center justify-center rounded-md bg-slate-900/70 text-white">
            <Maximize2 size={13} />
          </span>
        </button>
      )}

      {/* PAGE NUMBER */}

      <div className="border-t border-slate-100 px-2 py-2 text-center text-xs font-medium text-slate-600">
        Page {index + 1}
      </div>
    </article>
  );
}

/* PHOTO GALLERY WRAPPER */

export default function HomeworkPhotoGallery({ submissionId, photoCount, showHeader = true }) {
  return (
    <HomeworkPhotoGalleryContent
      key={submissionId}
      submissionId={submissionId}
      photoCount={photoCount}
      showHeader={showHeader}
    />
  );
}

/* PHOTO GALLERY CONTENT */

function HomeworkPhotoGalleryContent({ submissionId, photoCount, showHeader }) {
  const [preview, setPreview] = useState(null);

  const count = Math.min(5, Math.max(0, Math.floor(Number(photoCount) || 0)));

  if (!submissionId || !count) {
    return null;
  }

  return (
    <section className="min-w-0 space-y-3">
      {/* OPTIONAL HEADER */}

      {showHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Images size={19} className="text-indigo-600" />
            Submitted Photos
          </h3>

          <span className="rounded-md bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-600">
            {count} {count === 1 ? "photo" : "photos"}
          </span>
        </div>
      )}

      {/* RESPONSIVE PHOTO GRID */}

      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,96px),1fr))] gap-2">
        {Array.from({ length: count }, (_, index) => (
          <HomeworkPhoto
            key={`${submissionId}-${index}`}
            submissionId={submissionId}
            index={index}
            onPreview={setPreview}
          />
        ))}
      </div>

      {/* PREVIEW TIP */}

      <p className="text-[11px] text-slate-500">Tap a photo to view it in full size.</p>

      {/* FULL-SIZE PREVIEW */}

      {preview && <HomeworkPhotoPreview photo={preview} onClose={() => setPreview(null)} />}
    </section>
  );
}
