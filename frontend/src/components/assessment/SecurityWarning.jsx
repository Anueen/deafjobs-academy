import {
  AlertTriangle,
  ShieldAlert,
  Maximize,
  X,
} from "lucide-react";

export default function SecurityWarning({
  warning,
  violationCount,
  flaggedForReview,
  fullscreenSupported,
  isFullscreen,
  onFullscreen,
  onDismiss,
}) {
  if (!warning) return null;

  const Icon = flaggedForReview
    ? ShieldAlert
    : AlertTriangle;

  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-300
      bg-amber-50 p-4 text-amber-900"
    >
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 size-6 shrink-0" />

        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">
            {flaggedForReview
              ? "Repeated security warnings"
              : "Security warning"}
          </h3>

          <p className="mt-1 text-sm">
            {warning.message}
          </p>

          <p className="mt-2 text-xs font-medium">
            Warnings: {violationCount}
          </p>

          {flaggedForReview && (
            <p className="mt-2 text-sm">
              Your activity may require teacher review.
              You can continue your assessment.
            </p>
          )}

          {fullscreenSupported && !isFullscreen && (
            <button
              type="button"
              onClick={onFullscreen}
              className="mt-3 inline-flex items-center
              gap-2 rounded-lg bg-amber-600 px-4 py-2
              text-sm font-medium text-white
              hover:bg-amber-700"
            >
              <Maximize size={16} />
              Return to fullscreen
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss security warning"
          className="rounded-lg p-1 hover:bg-amber-100"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
