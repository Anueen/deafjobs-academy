import { useEffect, useRef, useState } from "react";

import {
  X,
  Eye,
  EyeOff,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ClipboardCheck,
} from "lucide-react";

import QuestionRenderer from "./QuestionRenderer";
import QuestionAnswerKey from "./QuestionAnswerKey";

import { getQuestionById } from "../../services/questionService";

import { evaluateAnswer } from "../../utils/evaluateAnswer";

import { isResponseComplete } from "../../utils/responseValidation";

import { QUESTION_TYPES } from "../../constants/questionTypes";

const QuestionPreviewModal = ({ questionId, onClose }) => {
  const dialogRef = useRef(null);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [response, setResponse] = useState(null);
  const [result, setResult] = useState(null);

  const [showAnswers, setShowAnswers] = useState(false);

  const [attempt, setAttempt] = useState(0);

  // OPEN DIALOG
  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => dialog.close();
  }, []);

  // FETCH PRIVATE QUESTION DETAILS
  useEffect(() => {
    let cancelled = false;

    const fetchQuestion = async () => {
      try {
        const data = await getQuestionById(questionId);

        if (!cancelled) {
          setDetails(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || err.message || "Unable to load question.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchQuestion();

    return () => {
      cancelled = true;
    };
  }, [questionId]);

  const question = details?.question;
  const answer = details?.answer;

  const questionType = QUESTION_TYPES.find((type) => type.value === question?.type);

  const canSubmit = question && isResponseComplete(question, response);

  // CHECK ANSWER
  const handleCheckAnswer = () => {
    if (!canSubmit || result) return;

    const evaluation = evaluateAnswer(question, answer, response);

    setResult(evaluation);
  };

  // RESET PREVIEW
  const handleReset = () => {
    setResponse(null);
    setResult(null);
    setShowAnswers(false);
    setAttempt((previous) => previous + 1);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="preview-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-hidden rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-900/60"
    >
      <div className="flex max-h-[92dvh] flex-col">
        {/* HEADER */}
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div>
            <div className="flex items-center gap-2">
              <Eye size={21} className="text-indigo-600" />

              <h2 id="preview-title" className="text-xl font-bold text-slate-900">
                Question Preview
              </h2>
            </div>

            <p className="mt-1 text-sm text-slate-500">Teacher-only interactive preview</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={22} />
          </button>
        </header>

        {/* BODY */}
        <main className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          {loading && (
            <div className="flex min-h-48 items-center justify-center">
              <LoaderCircle size={32} className="animate-spin text-indigo-600" />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl bg-red-50 p-4 text-red-700"
            >
              <AlertCircle size={20} className="shrink-0" />

              <p className="text-sm">{error}</p>
            </div>
          )}

          {question && answer && (
            <div className="space-y-6">
              {/* QUESTION METADATA */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-medium text-indigo-700">
                  {questionType?.label}
                </span>

                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-700">
                  {question.difficulty}
                </span>

                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                  {question.marks} Marks
                </span>

                <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-medium capitalize text-purple-700">
                  {question.gradingMode} Marking
                </span>
              </div>

              {/* INTERACTIVE QUESTION */}
              <QuestionRenderer
                key={`${questionId}-${attempt}`}
                question={question}
                response={response}
                onChange={setResponse}
                disabled={Boolean(result)}
              />

              {/* RESULT */}
              {result && (
                <div
                  role="status"
                  className={`rounded-2xl border p-5 ${
                    result.manual
                      ? "border-purple-200 bg-purple-50 text-purple-700"
                      : result.correct
                        ? "border-green-200 bg-green-50 text-green-700"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {result.manual ? (
                      <ClipboardCheck size={25} />
                    ) : result.correct ? (
                      <CheckCircle2 size={25} />
                    ) : (
                      <AlertCircle size={25} />
                    )}

                    <h4 className="font-bold">
                      {result.manual
                        ? "Manual Review Required"
                        : result.correct
                          ? "Correct Answer!"
                          : result.score > 0
                            ? "Partially Correct"
                            : "Incorrect Answer"}
                    </h4>
                  </div>

                  {result.manual ? (
                    <p className="mt-3 text-sm">
                      This answer requires teacher evaluation. Maximum marks: {result.total}.
                    </p>
                  ) : (
                    <p className="mt-3 text-xl font-bold">
                      Score: {result.score}/{result.total}
                    </p>
                  )}
                </div>
              )}

              {/* PRIVATE ANSWER KEY */}
              {showAnswers && <QuestionAnswerKey question={question} answer={answer} />}
            </div>
          )}
        </main>

        {/* FOOTER */}
        {question && answer && (
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white p-5">
            <button
              type="button"
              onClick={() => setShowAnswers((previous) => !previous)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700"
            >
              {showAnswers ? <EyeOff size={17} /> : <Eye size={17} />}

              {showAnswers ? "Hide Answers" : "Show Answers"}
            </button>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium"
              >
                <RotateCcw size={17} />
                Reset
              </button>

              <button
                type="button"
                disabled={!canSubmit || Boolean(result)}
                onClick={handleCheckAnswer}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {question.gradingMode === "manual" ? "Submit Preview" : "Check Answer"}
              </button>
            </div>
          </footer>
        )}
      </div>
    </dialog>
  );
};

export default QuestionPreviewModal;
