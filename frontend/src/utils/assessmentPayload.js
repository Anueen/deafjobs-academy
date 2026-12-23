import { createAssessmentDefaults } from "../constants/assessmentDefaults";

export const toLocalDateTime = (value) => {
  if (!value) return "";

  const date = typeof value.toDate === "function" ? value.toDate() : new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "";
  }

  const pad = (number) => String(number).padStart(2, "0");

  return (
    `${date.getFullYear()}-` +
    `${pad(date.getMonth() + 1)}-` +
    `${pad(date.getDate())}T` +
    `${pad(date.getHours())}:` +
    `${pad(date.getMinutes())}`
  );
};

export const buildAssessmentPayload = (form) => {
  const isPhoto = form.submissionMode === "photo";

  return {
    type: form.type,

    title: form.title.trim(),

    description: form.description.trim(),

    instructions: form.instructions.trim(),

    levelId: form.levelId,

    audience: {
      type: form.audience.type,

      batchIds: form.audience.type === "batches" ? [...form.audience.batchIds] : [],

      studentIds: form.audience.type === "students" ? [...form.audience.studentIds] : [],
    },

    submissionMode: form.submissionMode,

    questionMode: isPhoto ? "fixed" : form.questionMode,

    questionIds: !isPhoto && form.questionMode === "fixed" ? [...form.questionIds] : [],

    randomRules:
      !isPhoto && form.questionMode === "random"
        ? form.randomRules.map((rule) => ({
            topicId: rule.topicId,
            difficulty: rule.difficulty,
            count: Number(rule.count),
            marksPerQuestion: Number(rule.marksPerQuestion),
          }))
        : [],

    totalMarks: Number(form.totalMarks),

    passingMarks: Number(form.passingMarks),

    startAt: new Date(form.startAt).toISOString(),

    endAt: new Date(form.endAt).toISOString(),

    settings: {
      durationMinutes: form.settings.durationMinutes,

      maxAttempts: form.settings.maxAttempts,

      shuffleQuestions: !isPhoto && form.settings.shuffleQuestions,

      shuffleOptions: !isPhoto && form.settings.shuffleOptions,

      instantFeedback: form.settings.instantFeedback,

      antiCheating: form.settings.antiCheating,
    },
  };
};

export const mapAssessmentToForm = (assessment) => {
  const defaults = createAssessmentDefaults(assessment.type);

  return {
    type: assessment.type,

    title: assessment.title ?? "",

    description: assessment.description ?? "",

    instructions: assessment.instructions ?? "",

    levelId: assessment.levelId ?? "",

    audience: {
      type: assessment.audience?.type ?? defaults.audience.type,

      batchIds: [...(assessment.audience?.batchIds ?? [])],

      studentIds: [...(assessment.audience?.studentIds ?? [])],
    },

    submissionMode: assessment.submissionMode ?? defaults.submissionMode,

    questionMode: assessment.questionMode ?? defaults.questionMode,

    questionIds: [...(assessment.questionIds ?? [])],

    randomRules: (assessment.randomRules ?? []).map((rule) => ({ ...rule })),

    totalMarks: assessment.totalMarks ?? 0,

    passingMarks: assessment.passingMarks ?? 0,

    startAt: toLocalDateTime(assessment.startAt),

    endAt: toLocalDateTime(assessment.endAt),

    settings: {
      ...defaults.settings,
      ...assessment.settings,
    },
  };
};
