export const createAssessmentDefaults = (type = "assignment") => {
  const isExam = type === "test" || type === "exam";

  const isHomework = type === "homework";

  return {
    type,

    title: "",

    description: "",

    instructions: "",

    levelId: "",

    audience: {
      type: "batches",
      batchIds: [],
      studentIds: [],
    },

    submissionMode: isHomework ? "photo" : "online",

    questionMode: isExam ? "random" : "fixed",

    questionIds: [],

    randomRules: [],

    totalMarks: 0,

    passingMarks: 0,

    startAt: "",

    endAt: "",

    settings: {
      durationMinutes: isExam ? (type === "exam" ? 90 : 45) : null,

      maxAttempts: type === "assignment" ? 3 : 1,

      shuffleQuestions: isExam,

      shuffleOptions: isExam,

      instantFeedback: type === "assignment",

      antiCheating: isExam,
    },
  };
};
