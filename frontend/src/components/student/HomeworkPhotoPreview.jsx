import { useEffect, useRef, useState, useId } from "react";

import { X, ZoomIn, ZoomOut, RotateCcw, Check, Image } from "lucide-react";

export default function HomeworkPhotoPreview({ photo, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-4xl overflow-y-auto rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-950/80"
    >
      {/* HEADER */}

      <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
            <Image size={24} />
          </div>

          <div>
            <h2 id={titleId} className="font-bold text-slate-900 sm:text-lg">
              Photo Preview
            </h2>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">Is your handwriting clear?</p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Close photo preview"
          onClick={onClose}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
        >
          <X size={22} />
        </button>
      </div>

      {/* IMAGE VIEWPORT */}

      <div className="max-h-[55dvh] overflow-auto bg-slate-100 p-3 sm:max-h-[60dvh] sm:p-5">
        <div
          className="mx-auto"
          style={{
            width: `${zoom}%`,
          }}
        >
          <img
            src={photo.preview}
            alt="Your notebook homework"
            draggable={false}
            className="mx-auto block h-auto max-h-none w-full rounded-lg object-contain"
          />
        </div>
      </div>

      {/* ZOOM CONTROLS */}

      <div className="flex items-center justify-center gap-3 border-t border-slate-200 bg-slate-50 p-3">
        <button
          type="button"
          aria-label="Zoom out"
          disabled={zoom <= 100}
          onClick={() => setZoom((value) => Math.max(100, value - 25))}
          className="flex size-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
        >
          <ZoomOut size={21} />
        </button>

        <span className="min-w-14 text-center text-sm font-bold tabular-nums text-slate-700">
          {zoom}%
        </span>

        <button
          type="button"
          aria-label="Zoom in"
          disabled={zoom >= 250}
          onClick={() => setZoom((value) => Math.min(250, value + 25))}
          className="flex size-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
        >
          <ZoomIn size={21} />
        </button>

        <button
          type="button"
          aria-label="Reset zoom"
          onClick={() => setZoom(100)}
          className="flex size-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
        >
          <RotateCcw size={19} />
        </button>
      </div>

      {/* FOOTER */}

      <div className="space-y-3 p-4 sm:p-5">
        <p className="text-center text-xs text-slate-500">
          Use zoom to check your handwriting. Scroll to view the entire page.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 p-3 font-bold text-white hover:bg-orange-700"
        >
          <Check size={21} />
          Done
        </button>
      </div>
    </dialog>
  );
}
