import {
  useEffect,
  useState,
} from "react";

import {
  Images,
  LoaderCircle,
  AlertCircle,
  Maximize2,
  RefreshCw,
} from "lucide-react";

import {
  getHomeworkPhoto,
} from "../../services/homeworkService";

import HomeworkPhotoPreview from
  "../student/HomeworkPhotoPreview";

function HomeworkPhoto({
  submissionId,
  index,
  onPreview,
}) {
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
        const blob = await getHomeworkPhoto(
          submissionId,
          index,
          {
            signal: controller.signal,
          }
        );

        if (!active) return;

        objectUrl = URL.createObjectURL(blob);

        setPreview(objectUrl);
      } catch (error) {
        if (
          !active ||
          controller.signal.aborted
        ) {
          return;
        }

        setError(
          error.response?.status === 404
            ? "Photo unavailable."
            : "Unable to load photo."
        );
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
    <article className="overflow-hidden rounded-xl border border-slate-200">

      {loading ? (
        <div className="flex aspect-square flex-col items-center justify-center gap-2 bg-slate-50">

          <LoaderCircle
            size={26}
            className="animate-spin text-indigo-600"
          />

          <span className="text-xs text-slate-500">
            Loading photo...
          </span>
        </div>
      ) : error ? (
        <div className="flex aspect-square flex-col items-center justify-center gap-2 bg-red-50 p-3 text-center text-red-600">

          <AlertCircle size={26} />

          <p className="text-xs">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              setRetry((value) => value + 1)
            }
            className="flex items-center gap-1 rounded-lg bg-white px-3 py-2 text-xs font-semibold"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() =>
            onPreview({ preview })
          }
          aria-label={`Enlarge photo ${index + 1}`}
          className="relative block w-full"
        >
          <img
            src={preview}
            alt={`Submitted notebook page ${index + 1}`}
            className="aspect-square w-full bg-slate-100 object-contain"
          />

          <span className="absolute bottom-2 right-2 rounded-lg bg-black/60 p-2 text-white">
            <Maximize2 size={16} />
          </span>
        </button>
      )}

      <div className="p-3 text-center text-sm font-semibold text-slate-700">
        Photo {index + 1}
      </div>
    </article>
  );
}

export default function HomeworkPhotoGallery({
  submissionId,
  photoCount,
}) {
  const [preview, setPreview] = useState(null);

  const count = Math.min(
    5,
    Math.max(
      0,
      Math.floor(Number(photoCount) || 0)
    )
  );

  if (!submissionId || !count) {
    return null;
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">

      <div className="flex items-center justify-between">

        <h3 className="flex items-center gap-2 font-bold text-slate-900">

          <Images
            size={22}
            className="text-indigo-600"
          />

          Submitted Photos
        </h3>

        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
          {count} Photos
        </span>
      </div>

      <p className="text-sm text-slate-500">
        Tap a photo to enlarge it.
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

        {Array.from(
          { length: count },
          (_, index) => (
            <HomeworkPhoto
              key={`${submissionId}-${index}`}
              submissionId={submissionId}
              index={index}
              onPreview={setPreview}
            />
          )
        )}
      </div>

      {preview && (
        <HomeworkPhotoPreview
          photo={preview}
          onClose={() => setPreview(null)}
        />
      )}
    </section>
  );
}
