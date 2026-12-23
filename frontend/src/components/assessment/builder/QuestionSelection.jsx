import { ListChecks, Shuffle, Camera } from "lucide-react";

import FixedQuestionSelector from "./FixedQuestionSelector";
import RandomQuestionSelector from "./RandomQuestionSelector";

import {
  calculateFixedMarks,
  calculateRandomMarks,
  getEligibleQuestions,
  createRandomRule,
} from "../../../utils/assessmentUtils";

export default function QuestionSelection({ form, questions = [], topics = [], onChange }) {
  const selectedIds = form.questionIds ?? [];
  const randomRules = form.randomRules ?? [];

  const eligibleTopics = topics.filter(
    (topic) => topic.levelId === form.levelId && topic.active === true,
  );

  const eligibleQuestions = getEligibleQuestions(questions, form.levelId);

  // CREATE INITIAL RANDOM RULE

  const createInitialRule = () => {
    const topicIds = new Set(eligibleTopics.map((topic) => topic.id));

    const firstQuestion = eligibleQuestions.find((question) => topicIds.has(question.topicId));

    return {
      ...createRandomRule(),

      topicId: firstQuestion?.topicId ?? eligibleTopics[0]?.id ?? "",

      difficulty: firstQuestion?.difficulty ?? "easy",

      count: 1,

      marksPerQuestion: Number(firstQuestion?.marks) || 1,
    };
  };

  // CHANGE QUESTION MODE

  const changeMode = (mode) => {
    if (!form.levelId) return;

    if (mode === "random") {
      if (form.type === "homework") return;

      if (form.questionMode === "random" && randomRules.length > 0) {
        return;
      }

      const initialRules = [createInitialRule()];

      onChange({
        questionMode: "random",
        questionIds: [],
        randomRules: initialRules,
        totalMarks: calculateRandomMarks(initialRules),
        passingMarks: 0,
      });

      return;
    }

    if (mode === "fixed") {
      if (form.questionMode === "fixed") return;

      onChange({
        questionMode: "fixed",
        questionIds: [],
        randomRules: [],
        totalMarks: 0,
        passingMarks: 0,
      });
    }
  };

  // UPDATE FIXED QUESTIONS

  const updateFixedQuestions = (ids) => {
    const uniqueIds = [...new Set(ids)];

    const totalMarks = calculateFixedMarks(uniqueIds, eligibleQuestions);

    onChange({
      questionMode: "fixed",
      questionIds: uniqueIds,
      randomRules: [],
      totalMarks,

      passingMarks: Math.min(Number(form.passingMarks) || 0, totalMarks),
    });
  };

  // UPDATE RANDOM RULES

  const updateRandomRules = (rules) => {
    const totalMarks = calculateRandomMarks(rules);

    onChange({
      questionMode: "random",
      randomRules: rules,
      questionIds: [],
      totalMarks,

      passingMarks: Math.min(Number(form.passingMarks) || 0, totalMarks),
    });
  };

  // PHOTO HOMEWORK

  if (form.submissionMode === "photo") {
    return (
      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-6 text-center">
        <Camera size={35} className="mx-auto mb-3 text-blue-600" />

        <h3 className="font-semibold text-blue-900">Photo Submission Homework</h3>

        <p className="mt-2 text-sm text-blue-700">
          Students will complete their homework in notebooks and upload photos. Online question
          selection is not required.
        </p>
      </div>
    );
  }

  // LEVEL REQUIRED

  if (!form.levelId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
        Select an assessment level before choosing questions.
      </div>
    );
  }

  // AVAILABLE QUESTION MODES

  const modes = [
    {
      value: "fixed",
      title: "Fixed Questions",
      description: "Manually select questions",
      icon: ListChecks,
    },
    {
      value: "random",
      title: "Random Questions",
      description: "Automatically select questions",
      icon: Shuffle,
    },
  ].filter((mode) => form.type !== "homework" || mode.value === "fixed");

  const currentMode =
    form.questionMode === "random" && form.type !== "homework" ? "random" : "fixed";

  return (
    <div className="space-y-6">
      {/* QUESTION BANK SUMMARY */}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div>
          <p className="text-sm font-semibold text-slate-800">Question Bank</p>

          <p className="mt-1 text-xs text-slate-500">Active questions available for this level</p>
        </div>

        <span className="rounded-lg bg-indigo-100 px-3 py-2 text-sm font-bold text-indigo-700">
          {eligibleQuestions.length} Questions
        </span>
      </div>

      {/* NO QUESTIONS WARNING */}

      {eligibleQuestions.length === 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          No active questions are available for this level. Add or enable questions in the Question
          Bank.
        </div>
      )}

      {/* MODE SELECTION */}

      <div className="grid gap-3 sm:grid-cols-2">
        {modes.map((mode) => {
          const Icon = mode.icon;

          const selected = currentMode === mode.value;

          return (
            <button
              type="button"
              key={mode.value}
              aria-pressed={selected}
              onClick={() => changeMode(mode.value)}
              className={`cursor-pointer rounded-2xl border-2 p-5 text-left transition-all ${
                selected
                  ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100"
                  : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-start justify-between">
                <Icon size={26} className={selected ? "text-indigo-600" : "text-slate-500"} />

                <div
                  className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                    selected ? "border-indigo-600" : "border-slate-300"
                  }`}
                >
                  {selected && <div className="h-2.5 w-2.5 rounded-full bg-indigo-600" />}
                </div>
              </div>

              <h3 className="mt-3 font-semibold text-slate-900">{mode.title}</h3>

              <p className="mt-1 text-sm text-slate-500">{mode.description}</p>
            </button>
          );
        })}
      </div>

      {/* FIXED QUESTION SELECTOR */}

      {currentMode === "fixed" && (
        <FixedQuestionSelector
          key={`fixed-${form.levelId}`}
          questions={eligibleQuestions}
          topics={eligibleTopics}
          selectedIds={selectedIds}
          onChange={updateFixedQuestions}
        />
      )}

      {/* RANDOM QUESTION SELECTOR */}

      {currentMode === "random" && (
        <RandomQuestionSelector
          key={`random-${form.levelId}`}
          questions={eligibleQuestions}
          topics={eligibleTopics}
          rules={randomRules}
          onChange={updateRandomRules}
        />
      )}
    </div>
  );
}
