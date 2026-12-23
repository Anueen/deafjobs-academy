import { useEffect, useRef, useState } from "react";

import { X, LoaderCircle, AlertCircle } from "lucide-react";

import { getSubmissionById } from "../../services/submissionService";

import { GRADING_STATUS } from "../../constants/grading";
import ManualGradeForm from "./ManualGradeForm";

import { saveManualGrades } from "../../services/submissionService";
import QuestionRenderer from "./QuestionRenderer";

import HomeworkPhotoGallery from "./HomeworkPhotoGallery";

export default function SubmissionDetailsModal({ submission, onClose, onUpdated }) {
  const dialogRef = useRef(null);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [grades, setGrades] = useState({});
  const [photoMarks, setPhotoMarks] = useState("");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function loadDetails() {
      try {
        const data = await getSubmissionById(submission.id, {
          signal: controller.signal,
        });

        if (active) {
          setDetails(data);
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setError(error.response?.data?.message || "Unable to load submission.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDetails();

    return () => {
      active = false;
      controller.abort();
    };
  }, [submission.id]);
  const canGrade =
    details?.gradingStatus === "manual_review" && details?.resultStatus !== "published";

  const isPhoto = details?.submissionMode === "photo";

  const manualQuestions =
    details?.questions?.filter((question) => question.content.gradingMode === "manual") || [];

  function updateGrade(questionId, changes) {
    setGrades((previous) => ({
      ...previous,

      [questionId]: {
        ...previous[questionId],
        ...changes,
      },
    }));
  }

  function validMarks(value, maxMarks) {
    return (
      value !== undefined &&
      String(value).trim() !== "" &&
      Number.isFinite(Number(value)) &&
      Number(value) >= 0 &&
      Number(value) <= maxMarks
    );
  }

  async function handleSaveGrades() {
    if (!canGrade || saving) return;

    setSaveError("");

    let payload;

    if (isPhoto) {
      if (!validMarks(photoMarks, details.totalMarks)) {
        setSaveError("Please enter valid homework marks.");

        return;
      }

      payload = {
        photoMarks: Number(photoMarks),
        remarks,
      };
    } else {
      const invalid = manualQuestions.some(
        (question) => !validMarks(grades[question.id]?.obtainedMarks, question.marks),
      );

      if (invalid) {
        setSaveError("Please enter valid marks for every manual question.");

        return;
      }

      payload = {
        grades: manualQuestions.map((question) => ({
          questionId: question.id,

          obtainedMarks: Number(grades[question.id].obtainedMarks),

          feedback: grades[question.id]?.feedback || "",
        })),

        remarks,
      };
    }

    setSaving(true);

    try {
      await saveManualGrades(submission.id, payload);

      onUpdated?.();
      onClose();
    } catch (error) {
      setSaveError(error.response?.data?.message || "Unable to save grades.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[95%] max-w-4xl overflow-hidden rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-black/50"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Submission Details</h2>

            <p className="mt-1 text-sm text-slate-500">{submission.assessmentTitle}</p>

            <p className="mt-1 text-sm font-medium text-indigo-600">{submission.studentName}</p>
          </div>

          <button
            type="button"
            aria-label="Close submission"
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X size={22} />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {loading && (
            <div className="flex justify-center py-12">
              <LoaderCircle size={32} className="animate-spin text-indigo-600" />
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-red-700">
              <AlertCircle size={22} />
              {error}
            </div>
          )}

          {details && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-indigo-50 p-4">
                  <p className="text-sm text-indigo-600">Obtained Marks</p>

                  <p className="mt-1 text-2xl font-bold text-indigo-900">
                    {details.obtainedMarks ?? "—"}/{details.totalMarks}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Grading Status</p>

                  <p className="mt-2 font-bold text-slate-900">
                    {GRADING_STATUS[details.gradingStatus]?.label}
                  </p>
                </div>
              </div>

              {details.submissionMode === "photo" ? (
                <>
                  <HomeworkPhotoGallery submissionId={details.id} photoCount={details.photoCount} />

                  {canGrade && (
                    <ManualGradeForm
                      maxMarks={details.totalMarks}
                      value={photoMarks}
                      onMarksChange={setPhotoMarks}
                      disabled={saving}
                    />
                  )}
                </>
              ) : (
                details.questions.map((question, index) => (
                  <section
                    key={question.id}
                    className="space-y-4 rounded-2xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-indigo-600">
                        Question {index + 1}
                      </span>

                      <span className="rounded-lg bg-slate-100 px-3 py-1 text-sm font-semibold">
                        {question.grade?.obtainedMarks ?? "—"}/{question.marks}
                      </span>
                    </div>

                    <QuestionRenderer
                      question={{
                        ...question.content,
                        id: question.id,
                        marks: question.marks,
                      }}
                      response={question.response}
                      onChange={() => {}}
                      disabled={true}
                    />
                    {canGrade && question.content.gradingMode === "manual" && (
                      <ManualGradeForm
                        maxMarks={question.marks}
                        value={grades[question.id]?.obtainedMarks}
                        feedback={grades[question.id]?.feedback}
                        onMarksChange={(value) =>
                          updateGrade(question.id, {
                            obtainedMarks: value,
                          })
                        }
                        onFeedbackChange={(value) =>
                          updateGrade(question.id, {
                            feedback: value,
                          })
                        }
                        disabled={saving}
                      />
                    )}
                    <div className="rounded-lg bg-slate-50 p-3 text-sm">
                      {question.grade?.graded ? (
                        <span className="font-semibold text-slate-700">
                          Awarded marks: {question.grade.obtainedMarks}/{question.marks}
                        </span>
                      ) : (
                        <span className="font-medium text-amber-700">
                          {question.content.gradingMode === "manual"
                            ? "Requires manual grading"
                            : "Awaiting automatic grading"}
                        </span>
                      )}
                    </div>
                  </section>
                ))
              )}
            </>
          )}
        </div>
        {canGrade && (
          <div className="shrink-0 space-y-3 border-t border-slate-200 p-4">
            <label className="text-sm font-bold text-slate-700">Overall Teacher Remarks</label>

            <textarea
              rows={2}
              maxLength={3000}
              value={remarks}
              disabled={saving}
              onChange={(event) => setRemarks(event.target.value)}
              placeholder="Overall feedback for the student..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-indigo-500"
            />

            {saveError && (
              <p role="alert" className="text-sm text-red-600">
                {saveError}
              </p>
            )}
          </div>
        )}
        <footer className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-slate-200 p-4">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 disabled:opacity-50"
          >
            Close
          </button>

          {canGrade && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveGrades}
              className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Complete Grading"}
            </button>
          )}
        </footer>
      </div>
    </dialog>
  );
}
