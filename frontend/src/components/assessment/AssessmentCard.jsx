import {
  CalendarDays,
  Clock,
  Users,
  ListChecks,
  Send,
  Lock,
  Archive,
  Shuffle,
  Pencil,
  Trash2,
  Eye,
  Camera,
} from "lucide-react";

const statusColors = {
  draft: "bg-amber-100 text-amber-700",
  published: "bg-emerald-100 text-emerald-700",
  closed: "bg-red-100 text-red-700",
  archived: "bg-slate-100 text-slate-600",
};

const formatDate = (value) => {
  if (!value) return "Not scheduled";

  const date = typeof value.toDate === "function" ? value.toDate() : new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Invalid date";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

export default function AssessmentCard({
  assessment,
  levelName,
  onView,
  onEdit,
  onDelete,
  onPublish,
  onClose,
  onArchive,
  processing,
}) {
  const isDraft = assessment.status === "draft";

  const isPhoto = assessment.submissionMode === "photo";

  const isRandom = assessment.questionMode === "random";

  const questionCount = isRandom
    ? (assessment.randomRules ?? []).reduce((total, rule) => total + rule.count, 0)
    : (assessment.questionIds ?? []).length;

  const audience = assessment.audience;

  const audienceLabel =
    audience?.type === "all"
      ? "All eligible students"
      : audience?.type === "batches"
        ? `${audience.batchIds.length} batches`
        : `${audience?.studentIds?.length ?? 0} students`;

  const ModeIcon = isPhoto ? Camera : isRandom ? Shuffle : ListChecks;

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-md">
      {/* HEADER */}

      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <ModeIcon size={22} />
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
            statusColors[assessment.status] ?? statusColors.draft
          }`}
        >
          {assessment.status}
        </span>
      </div>

      {/* DETAILS */}

      <h3 className="mt-4 break-words text-lg font-semibold text-slate-900">{assessment.title}</h3>

      <p className="mt-1 text-xs font-medium text-indigo-600">{levelName}</p>

      <p className="mt-3 line-clamp-2 min-h-10 text-sm text-slate-500">
        {assessment.description || "No description provided."}
      </p>

      {/* STATISTICS */}

      <div className="my-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">{isPhoto ? "Submission" : "Questions"}</p>

          <p className="mt-1 font-bold text-slate-900">{isPhoto ? "Photo" : questionCount}</p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Total Marks</p>

          <p className="mt-1 font-bold text-slate-900">{assessment.totalMarks}</p>
        </div>
      </div>

      {/* SCHEDULE */}

      <div className="space-y-3 text-sm text-slate-600">
        <div className="flex items-start gap-2">
          <Users size={16} className="mt-0.5 shrink-0" />

          <span>{audienceLabel}</span>
        </div>

        <div className="flex items-start gap-2">
          <Clock size={16} className="mt-0.5 shrink-0" />

          <span>
            {assessment.settings?.durationMinutes
              ? `${assessment.settings.durationMinutes} minutes`
              : "No time limit"}
          </span>
        </div>

        <div className="flex items-start gap-2">
          <CalendarDays size={16} className="mt-0.5 shrink-0" />

          <div>
            <p className="text-xs text-slate-400">Available From</p>

            <p>{formatDate(assessment.startAt)}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <CalendarDays size={16} className="mt-0.5 shrink-0" />

          <div>
            <p className="text-xs text-slate-400">Deadline</p>

            <p>{formatDate(assessment.endAt)}</p>
          </div>
        </div>
      </div>

      {/* ACTIONS */}

      <div className="mt-auto pt-5">
        <div className="flex items-center gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => onView(assessment)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-50 px-3 py-2.5 text-sm font-medium text-indigo-600 hover:bg-indigo-100"
          >
            <Eye size={16} />
            View Details
          </button>

          {isDraft && (
            <>
              <button
                type="button"
                aria-label="Edit assessment"
                title="Edit assessment"
                disabled={processing}
                onClick={() => onEdit(assessment)}
                className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <Pencil size={17} />
              </button>

              <button
                type="button"
                aria-label="Delete draft"
                title="Delete draft"
                disabled={processing}
                onClick={() => onDelete(assessment)}
                className="rounded-xl border border-red-100 p-2.5 text-red-500 hover:bg-red-50 disabled:opacity-40"
              >
                <Trash2 size={17} />
              </button>
            </>
          )}

          {/* ASSESSMENT LIFECYCLE ACTIONS */}

          {assessment.status === "draft" && (
            <button
              type="button"
              disabled={processing}
              onClick={() => onPublish(assessment)}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send size={17} />
              Publish Assessment
            </button>
          )}

          {assessment.status === "published" && (
            <button
              type="button"
              disabled={processing}
              onClick={() => onClose(assessment)}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-50"
            >
              <Lock size={17} />
              Close Assessment
            </button>
          )}

          {assessment.status === "closed" && (
            <button
              type="button"
              disabled={processing}
              onClick={() => onArchive(assessment)}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              <Archive size={17} />
              Archive Assessment
            </button>
          )}

          {assessment.status === "archived" && (
            <div className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-slate-100 p-3 text-sm text-slate-500">
              <Archive size={16} />
              Archived Assessment
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
