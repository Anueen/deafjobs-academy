import { useEffect, useRef, useState } from "react";

import {
  X,
  Upload,
  Download,
  FileJson,
  FileSpreadsheet,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import { parseQuestionFile } from "../../../utils/questionImport";

import { downloadImportTemplate } from "../../../constants/questionImportTemplates";

const QuestionImportModal = ({ levels, topics, onClose, onImport }) => {
  const dialogRef = useRef(null);
  const busyRef = useRef(false);

  const [file, setFile] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [errors, setErrors] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => dialog.close();
  }, []);

  const handleClose = () => {
    if (!busyRef.current) {
      onClose();
    }
  };

  const handleFile = async (event) => {
    if (busyRef.current) return;

    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    busyRef.current = true;

    setFile(selectedFile);
    setQuestions([]);
    setErrors([]);
    setError("");
    setLoading(true);

    try {
      const parsed = await parseQuestionFile(selectedFile);

      setQuestions(parsed);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      busyRef.current = false;
    }
  };

  const handleImport = async () => {
    if (busyRef.current || !questions.length) {
      return;
    }

    busyRef.current = true;

    setSaving(true);
    setErrors([]);
    setError("");

    try {
      await onImport(questions);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Import failed");

      setErrors(err.response?.data?.errors || []);
    } finally {
      setSaving(false);
      busyRef.current = false;
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="import-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-hidden rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-900/60"
    >
      <div className="flex max-h-[92dvh] flex-col">
        {/* HEADER */}
        <header className="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 id="import-title" className="text-xl font-bold text-slate-900">
              Bulk Import Questions
            </h2>

            <p className="mt-1 text-sm text-slate-500">Import up to 100 questions at once.</p>
          </div>

          <button
            type="button"
            disabled={saving || loading}
            onClick={handleClose}
            aria-label="Close import"
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X size={22} />
          </button>
        </header>

        {/* BODY */}
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
          {/* DOWNLOAD TEMPLATES */}
          <section className="space-y-3">
            <h3 className="font-semibold text-slate-800">Download Template</h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => downloadImportTemplate("json")}
                className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-left"
              >
                <FileJson className="shrink-0 text-indigo-600" />

                <div className="flex-1">
                  <p className="font-semibold text-indigo-700">JSON Template</p>

                  <p className="text-xs text-indigo-500">Supports all 12 question types</p>
                </div>

                <Download size={18} />
              </button>

              <button
                type="button"
                onClick={() => downloadImportTemplate("csv")}
                className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-left"
              >
                <FileSpreadsheet className="shrink-0 text-green-600" />

                <div className="flex-1">
                  <p className="font-semibold text-green-700">CSV Template</p>

                  <p className="text-xs text-green-600">Excel-compatible format</p>
                </div>

                <Download size={18} />
              </button>
            </div>
          </section>

          {/* LEVEL AND TOPIC REFERENCES */}
          <details className="rounded-xl border border-slate-200 p-4">
            <summary className="cursor-pointer text-sm font-semibold">
              View Level and Topic IDs
            </summary>

            <div className="mt-4 space-y-4">
              {levels
                .filter((level) => level.active)
                .map((level) => (
                  <div key={level.id}>
                    <p className="font-semibold">{level.name}</p>

                    <p className="text-xs text-indigo-600">{level.id}</p>

                    <div className="mt-2 space-y-2">
                      {topics
                        .filter((topic) => topic.levelId === level.id && topic.active)
                        .map((topic) => (
                          <div
                            key={topic.id}
                            className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 p-2 text-xs"
                          >
                            <span>{topic.title}</span>

                            <code className="break-all text-indigo-600">{topic.id}</code>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
            </div>
          </details>

          {/* FILE UPLOAD */}
          <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-8 text-center hover:bg-indigo-50">
            <Upload size={32} className="text-indigo-600" />

            <span className="font-semibold text-slate-700">Select JSON or CSV file</span>

            <span className="text-xs text-slate-500">Maximum file size: 1 MB</span>

            <input
              type="file"
              accept=".json,.csv"
              disabled={saving || loading}
              onChange={handleFile}
              className="sr-only"
            />

            {file && (
              <span className="max-w-full break-all text-sm text-indigo-600">{file.name}</span>
            )}
          </label>

          {loading && (
            <div role="status" className="flex items-center justify-center gap-2 text-indigo-600">
              <LoaderCircle size={20} className="animate-spin" />
              Reading file...
            </div>
          )}

          {/* ERROR */}
          {error && (
            <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
              <div className="flex items-center gap-2">
                <AlertCircle size={20} />

                <p className="font-semibold">{error}</p>
              </div>

              {errors.length > 0 && (
                <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                  {errors.map((item, index) => (
                    <p key={index} className="rounded-lg bg-white p-2 text-xs">
                      Question {item.row}: {item.message}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* IMPORT PREVIEW */}
          {questions.length > 0 && (
            <section className="space-y-3">
              <div className="rounded-xl bg-indigo-50 p-4 text-indigo-700">
                <p className="font-semibold">{questions.length} questions loaded</p>

                <p className="mt-1 text-xs">Ready for server validation.</p>
              </div>

              <div className="max-h-64 space-y-2 overflow-y-auto">
                {questions.map((question, index) => (
                  <div key={index} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex flex-wrap justify-between gap-2">
                      <p className="text-sm font-semibold">
                        {index + 1}. {question.instruction}
                      </p>

                      <span className="rounded-full bg-indigo-50 px-2 py-1 text-xs text-indigo-600">
                        {question.type}
                      </span>
                    </div>

                    {question.question && (
                      <p className="mt-1 text-sm text-slate-600">{question.question}</p>
                    )}

                    <p className="mt-2 text-xs text-slate-400">
                      {question.levelId} · {question.topicId}
                      {" · "}
                      {question.marks} marks
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* FOOTER */}
        <footer className="flex flex-wrap justify-end gap-3 border-t border-slate-200 p-5">
          <button
            type="button"
            disabled={saving || loading}
            onClick={handleClose}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={saving || loading || questions.length === 0}
            onClick={handleImport}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            {saving ? <LoaderCircle size={18} className="animate-spin" /> : <Upload size={18} />}

            {saving ? "Importing..." : `Import ${questions.length} Questions`}
          </button>
        </footer>
      </div>
    </dialog>
  );
};

export default QuestionImportModal;
