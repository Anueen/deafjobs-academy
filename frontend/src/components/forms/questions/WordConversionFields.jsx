import { Plus, Trash2, ArrowRight } from "lucide-react";

import {
  createOption,
} from "../../../constants/questionDefaults";

const WordConversionFields = ({ data, onChange }) => {
  const words = data.words || [];
  const correctAnswers = data.correctAnswers || [];

  const inputClass =
    "w-full min-w-0 rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-indigo-500";

  const addWord = () => {
    if (words.length >= 20) return;

    const word = createOption();

    onChange({
      words: [...words, word],
      correctAnswers: [
        ...correctAnswers,
        {
          wordId: word.id,
          answers: [""],
        },
      ],
    });
  };

  const removeWord = (id) => {
    if (words.length <= 1) return;

    onChange({
      words: words.filter((word) => word.id !== id),
      correctAnswers: correctAnswers.filter(
        (answer) => answer.wordId !== id,
      ),
    });
  };

  const updateWord = (id, text) => {
    onChange({
      words: words.map((word) =>
        word.id === id ? { ...word, text } : word,
      ),
    });
  };

  const updateAnswers = (id, answers) => {
    const exists = correctAnswers.some(
      (answer) => answer.wordId === id,
    );

    onChange({
      correctAnswers: exists
        ? correctAnswers.map((answer) =>
            answer.wordId === id
              ? { ...answer, answers }
              : answer,
          )
        : [
            ...correctAnswers,
            { wordId: id, answers },
          ],
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h4 className="font-semibold text-slate-900">
          Word Conversion
        </h4>

        <p className="mt-1 text-xs text-slate-500">
          Enter each original word and its accepted answers.
        </p>
      </div>

      {words.map((word, index) => {
        const answers =
          correctAnswers.find(
            (answer) => answer.wordId === word.id,
          )?.answers || [""];

        return (
          <div
            key={word.id}
            className="space-y-4 rounded-xl border border-slate-200 p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">
                Word {index + 1}
              </span>

              <button
                type="button"
                disabled={words.length <= 1}
                onClick={() => removeWord(word.id)}
                aria-label={`Remove word ${index + 1}`}
                className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-30"
              >
                <Trash2 size={17} />
              </button>
            </div>

            <label className="block space-y-2 text-sm font-medium">
              Original Word

              <input
                required
                maxLength={500}
                value={word.text}
                onChange={(e) =>
                  updateWord(word.id, e.target.value)
                }
                placeholder="e.g. Child"
                className={inputClass}
              />
            </label>

            <div className="flex justify-center text-indigo-500">
              <ArrowRight
                size={20}
                className="rotate-90"
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-green-700">
                Accepted Answers
              </p>

              {answers.map((answer, answerIndex) => (
                <div
                  key={answerIndex}
                  className="flex items-center gap-2"
                >
                  <input
                    required
                    maxLength={500}
                    value={answer}
                    aria-label={`Accepted answer ${answerIndex + 1} for word ${index + 1}`}
                    onChange={(e) =>
                      updateAnswers(
                        word.id,
                        answers.map((item, i) =>
                          i === answerIndex
                            ? e.target.value
                            : item,
                        ),
                      )
                    }
                    placeholder="e.g. Children"
                    className={inputClass}
                  />

                  <button
                    type="button"
                    disabled={answers.length <= 1}
                    onClick={() =>
                      updateAnswers(
                        word.id,
                        answers.filter(
                          (_, i) => i !== answerIndex,
                        ),
                      )
                    }
                    aria-label={`Remove accepted answer ${answerIndex + 1}`}
                    className="p-2 text-red-500 disabled:opacity-30"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}

              <button
                type="button"
                disabled={answers.length >= 10}
                onClick={() =>
                  updateAnswers(word.id, [...answers, ""])
                }
                className="text-sm font-medium text-indigo-600 disabled:opacity-40"
              >
                + Add Alternative Answer
              </button>
            </div>
          </div>
        );
      })}

      <button
        type="button"
        disabled={words.length >= 20}
        onClick={addWord}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 p-3 text-sm font-medium text-indigo-600 disabled:opacity-40"
      >
        <Plus size={18} />
        Add Word ({words.length}/20)
      </button>
    </div>
  );
};

export default WordConversionFields;
