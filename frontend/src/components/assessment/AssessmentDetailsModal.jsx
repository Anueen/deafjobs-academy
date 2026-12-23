import { useEffect, useRef } from "react";
import { X, ClipboardList } from "lucide-react";

const formatDate = (value) => {
  if (!value) return "Not scheduled";

  const date = typeof value.toDate === "function" ? value.toDate() : new Date(value);

  return Number.isFinite(date.getTime()) ? date.toLocaleString("en-IN") : "Invalid date";
};

function DetailItem({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-xs text-slate-500">{label}</p>

      <p className="mt-1 break-words text-sm font-semibold capitalize text-slate-800">{value}</p>
    </div>
  );
}

export default function AssessmentDetailsModal({
  assessment,
  levels = [],
  topics = [],
  questions = [],
  batches = [],
  students = [],
  onClose,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const level = levels.find((item) => item.id === assessment.levelId);

  const questionMap = new Map(questions.map((item) => [item.id, item]));

  const topicMap = new Map(topics.map((item) => [item.id, item.title]));

  const batchMap = new Map(batches.map((item) => [item.id, item.name]));

  const studentMap = new Map(students.map((item) => [item.id, item.name]));

  const settings = assessment.settings ?? {};

  const audience = assessment.audience;

  const isPhoto = assessment.submissionMode === "photo";

  const isRandom = assessment.questionMode === "random";

  const audienceNames =
    audience?.type === "batches"
      ? audience.batchIds.map((id) => batchMap.get(id) ?? "Unavailable batch")
      : audience?.type === "students"
        ? audience.studentIds.map((id) => studentMap.get(id) ?? "Unavailable student")
        : ["All eligible students in this level"];

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[90dvh] w-[95%] max-w-3xl overflow-hidden rounded-2xl bg-white p-0 shadow-xl backdrop:bg-slate-900/60"
    >
      <div className="flex max-h-[90dvh] flex-col">
        {/* HEADER */}

        <header className="flex items-center justify-between border-b border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <ClipboardList size={24} className="text-indigo-600" />

            <div>
              <h2 className="text-lg font-bold">Assessment Details</h2>

              <p className="text-xs capitalize text-slate-500">{assessment.type}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close details"
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X size={22} />
          </button>
        </header>

        {/* CONTENT */}

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
          <section>
            <h3 className="break-words text-xl font-bold text-slate-900">{assessment.title}</h3>

            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
              {assessment.description || "No description provided."}
            </p>
          </section>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DetailItem label="Level" value={level?.name ?? "Unknown level"} />

            <DetailItem label="Status" value={assessment.status} />

            <DetailItem label="Total Marks" value={assessment.totalMarks} />

            <DetailItem label="Passing Marks" value={assessment.passingMarks} />

            <DetailItem label="Question Mode" value={isPhoto ? "Photo" : assessment.questionMode} />

            <DetailItem label="Attempts" value={settings.maxAttempts ?? 1} />
          </div>

          <section>
            <h3 className="mb-3 font-semibold">Instructions</h3>

            <div className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              {assessment.instructions || "No additional instructions."}
            </div>
          </section>

          <section>
            <h3 className="mb-3 font-semibold">Target Audience</h3>

            <div className="space-y-2">
              {audienceNames.map((name, index) => (
                <div key={index} className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-700">
                  {name}
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-3 font-semibold">Schedule</h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Available From" value={formatDate(assessment.startAt)} />

              <DetailItem label="Deadline" value={formatDate(assessment.endAt)} />
            </div>
          </section>

          <section>
            <h3 className="mb-3 font-semibold">Assessment Settings</h3>

            <div className="grid grid-cols-2 gap-3">
              <DetailItem
                label="Duration"
                value={
                  settings.durationMinutes ? `${settings.durationMinutes} minutes` : "Unlimited"
                }
              />

              <DetailItem
                label="Shuffle Questions"
                value={settings.shuffleQuestions ? "Yes" : "No"}
              />

              <DetailItem label="Shuffle Options" value={settings.shuffleOptions ? "Yes" : "No"} />

              <DetailItem
                label="Instant Feedback"
                value={settings.instantFeedback ? "Yes" : "No"}
              />

              <DetailItem
                label="Anti-Cheating"
                value={settings.antiCheating ? "Configured" : "Off"}
              />
            </div>
          </section>

          <section>
            <h3 className="mb-3 font-semibold">
              {isPhoto
                ? "Photo Submission"
                : isRandom
                  ? "Random Question Rules"
                  : "Selected Questions"}
            </h3>

            {isPhoto && (
              <p className="rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
                Students will submit notebook photos.
              </p>
            )}

            {!isPhoto &&
              !isRandom &&
              (assessment.questionIds ?? []).map((id, index) => {
                const question = questionMap.get(id);

                return (
                  <div
                    key={id}
                    className="mb-2 flex items-start gap-3 rounded-xl border border-slate-200 p-3"
                  >
                    <span className="font-bold text-indigo-600">{index + 1}.</span>

                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm">
                        {question?.question ?? "Unavailable question"}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {question ? `${question.marks} marks` : "Question unavailable"}
                      </p>
                    </div>
                  </div>
                );
              })}

            {!isPhoto &&
              isRandom &&
              (assessment.randomRules ?? []).map((rule, index) => (
                <div key={index} className="mb-2 rounded-xl border border-slate-200 p-4">
                  <p className="font-medium">{topicMap.get(rule.topicId) ?? "Unknown topic"}</p>

                  <p className="mt-1 text-sm capitalize text-slate-500">
                    {rule.difficulty} · {rule.count} questions
                  </p>

                  <p className="mt-2 text-sm font-semibold text-indigo-600">
                    {rule.count} × {rule.marksPerQuestion} = {rule.count * rule.marksPerQuestion}{" "}
                    marks
                  </p>
                </div>
              ))}
          </section>
        </div>

        <footer className="flex justify-end border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white"
          >
            Close
          </button>
        </footer>
      </div>
    </dialog>
  );
}
