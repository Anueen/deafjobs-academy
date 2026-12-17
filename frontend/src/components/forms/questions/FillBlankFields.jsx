import { Plus, Trash2 } from "lucide-react";

import {
  createOption,
} from "../../../constants/questionDefaults";

const FillBlankFields = ({ data, onChange }) => {
  const sequence = data.sequence || [];
  const answers = data.correctAnswers || [];
  const options = data.options || [];

  const inputClass =
    "min-w-0 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500";

  // FIND ANSWER INDEX FOR A BLANK
  const getBlankIndex = (index) =>
    sequence
      .slice(0, index)
      .filter((item) => item === null).length;

  // UPDATE EXISTING TEXT
  const updateText = (index, text) => {
    onChange({
      sequence: sequence.map((item, i) =>
        i === index ? text : item,
      ),
    });
  };

  // ADD TEXT
  const addText = () => {
    if (sequence.length >= 50) return;

    onChange({
      sequence: [...sequence, ""],
    });
  };

  // ADD BLANK
  const addBlank = () => {
    if (
      sequence.length >= 50 ||
      answers.length >= 20
    ) {
      return;
    }

    onChange({
      sequence: [...sequence, null],
      correctAnswers: [...answers, ""],
    });
  };

  // REMOVE TEXT OR BLANK
  const removeItem = (index) => {
    if (sequence.length <= 2) return;

    const isBlank = sequence[index] === null;
    const blankIndex = getBlankIndex(index);

    onChange({
      sequence: sequence.filter(
        (_, i) => i !== index,
      ),

      correctAnswers: isBlank
        ? answers.filter((_, i) => i !== blankIndex)
        : answers,
    });
  };

  // UPDATE CORRECT ANSWER
  const updateAnswer = (index, value) => {
    onChange({
      correctAnswers: answers.map((answer, i) =>
        i === index ? value : answer,
      ),
    });
  };

  // ADD ANSWER OPTION
  const addOption = () => {
    if (options.length >= 10) return;

    onChange({
      options: [
        ...options,
        createOption(),
      ],
    });
  };

  // UPDATE ANSWER OPTION
  const updateOption = (id, text) => {
    onChange({
      options: options.map((option) =>
        option.id === id
          ? { ...option, text }
          : option,
      ),
    });
  };

  // REMOVE ANSWER OPTION
  const removeOption = (id) => {
    onChange({
      options: options.filter(
        (option) => option.id !== id,
      ),
    });
  };

  return (
    <div className="space-y-6">
      {/* QUESTION SEQUENCE */}
      <section className="space-y-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">
            Build Question Sequence
          </h4>

          <p className="mt-1 text-xs text-slate-500">
            Add letters, words, sentences and blanks.
          </p>
        </div>

        {sequence.map((item, index) => (
          <div
            key={index}
            className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"
          >
            <span className="text-xs font-medium text-slate-400">
              {index + 1}.
            </span>

            {item === null ? (
              <div className="flex-1 rounded-lg bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-600">
                Blank {getBlankIndex(index) + 1}
              </div>
            ) : (
              <input
                type="text"
                required
                maxLength={500}
                value={item}
                onChange={(e) =>
                  updateText(index, e.target.value)
                }
                aria-label={`Sequence item ${index + 1}`}
                placeholder="Enter letter, word or text"
                className={inputClass}
              />
            )}

            <button
              type="button"
              disabled={sequence.length <= 2}
              onClick={() => removeItem(index)}
              aria-label={`Remove item ${index + 1}`}
              className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-30"
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={sequence.length >= 50}
            onClick={addText}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium disabled:opacity-40"
          >
            <Plus size={17} />
            Add Text
          </button>

          <button
            type="button"
            disabled={
              sequence.length >= 50 ||
              answers.length >= 20
            }
            onClick={addBlank}
            className="flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-600 disabled:opacity-40"
          >
            <Plus size={17} />
            Add Blank
          </button>
        </div>
      </section>

      {/* LIVE PREVIEW */}
      <section className="rounded-2xl bg-slate-50 p-5">
        <h4 className="text-sm font-semibold text-slate-700">
          Question Preview
        </h4>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {sequence.map((item, index) => (
            <span
              key={index}
              className={`break-all rounded-lg px-4 py-3 font-semibold ${
                item === null
                  ? "border-2 border-dashed border-indigo-400 bg-indigo-50 text-indigo-600"
                  : "bg-white text-slate-700"
              }`}
            >
              {item === null ? "___" : item || "Text"}
            </span>
          ))}
        </div>
      </section>

      {/* CORRECT ANSWERS */}
      <section className="space-y-3">
        <h4 className="text-sm font-semibold text-slate-900">
          Correct Answers
        </h4>

        {answers.length === 0 && (
          <p className="text-sm text-red-600">
            Add at least one blank.
          </p>
        )}

        {answers.map((answer, index) => (
          <label
            key={index}
            className="flex items-center gap-3"
          >
            <span className="shrink-0 rounded-lg bg-green-100 px-3 py-2 text-sm font-medium text-green-700">
              Blank {index + 1}
            </span>

            <input
              type="text"
              required
              maxLength={500}
              value={answer}
              onChange={(e) =>
                updateAnswer(index, e.target.value)
              }
              placeholder="Correct answer"
              className={inputClass}
            />
          </label>
        ))}
      </section>

      {/* OPTIONAL ANSWER OPTIONS */}
      <section className="space-y-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">
            Answer Options (Optional)
          </h4>

          <p className="mt-1 text-xs text-slate-500">
            Without options, students will type their answers.
            With options, students will select answers.
            Add at least two options when using selection.
          </p>
        </div>

        {options.map((option, index) => (
          <div
            key={option.id}
            className="flex items-center gap-3"
          >
            <input
              type="text"
              required
              maxLength={500}
              value={option.text}
              onChange={(e) =>
                updateOption(option.id, e.target.value)
              }
              aria-label={`Answer option ${index + 1}`}
              placeholder={`Option ${index + 1}`}
              className={inputClass}
            />

            <button
              type="button"
              onClick={() => removeOption(option.id)}
              aria-label={`Remove option ${index + 1}`}
              className="rounded-lg p-2 text-red-500 hover:bg-red-50"
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}

        <button
          type="button"
          disabled={options.length >= 10}
          onClick={addOption}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-600 disabled:opacity-40"
        >
          <Plus size={17} />
          Add Option ({options.length}/10)
        </button>
      </section>
    </div>
  );
};

export default FillBlankFields;
