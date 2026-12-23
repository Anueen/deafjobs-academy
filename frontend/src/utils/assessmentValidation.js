import {
  calculateFixedMarks,
  calculateRandomMarks,
  calculateRandomQuestionCount,
  getEligibleQuestions,
  getRandomRuleAvailability,
  getRandomRuleKey,
} from "./assessmentUtils";

export const validateQuestionSelection = (form, questions, topics) => {
  if (!form.levelId) {
    return "Please select a level.";
  }

  if (form.submissionMode === "photo") {
    if (form.type !== "homework") {
      return "Photo submission is only allowed for homework.";
    }

    if (form.questionMode !== "fixed" || form.questionIds.length || form.randomRules.length) {
      return "Photo homework cannot contain online questions.";
    }

    return null;
  }

  const eligibleQuestions = getEligibleQuestions(questions, form.levelId);

  if (form.questionMode === "fixed") {
    if (!form.questionIds.length) {
      return "Please select at least one question.";
    }

    if (form.randomRules.length) {
      return "Fixed mode cannot contain random rules.";
    }

    if (form.questionIds.length > 200) {
      return "Maximum 200 questions are allowed.";
    }

    if (new Set(form.questionIds).size !== form.questionIds.length) {
      return "Duplicate questions are not allowed.";
    }

    const eligibleIds = new Set(eligibleQuestions.map((question) => question.id));

    if (form.questionIds.some((id) => !eligibleIds.has(id))) {
      return "Some selected questions are unavailable.";
    }

    if (calculateFixedMarks(form.questionIds, eligibleQuestions) !== form.totalMarks) {
      return "Total marks do not match selected questions.";
    }
  } else if (form.questionMode === "random") {
    if (form.type === "homework") {
      return "Homework cannot use random questions.";
    }

    if (form.questionIds.length) {
      return "Random mode cannot contain fixed questions.";
    }

    if (!form.randomRules.length || form.randomRules.length > 50) {
      return "Please configure between 1 and 50 random rules.";
    }

    const usedRules = new Set();

    const eligibleTopicIds = new Set(
      topics
        .filter((topic) => topic.levelId === form.levelId && topic.active === true)
        .map((topic) => topic.id),
    );

    for (const [index, rule] of form.randomRules.entries()) {
      const prefix = `Rule ${index + 1}`;

      if (!eligibleTopicIds.has(rule.topicId)) {
        return `${prefix}: Select a valid topic.`;
      }

      if (!["easy", "medium", "hard"].includes(rule.difficulty)) {
        return `${prefix}: Invalid difficulty.`;
      }

      if (!Number.isInteger(rule.count) || rule.count < 1 || rule.count > 100) {
        return `${prefix}: Invalid question count.`;
      }

      if (
        !Number.isInteger(rule.marksPerQuestion) ||
        rule.marksPerQuestion < 1 ||
        rule.marksPerQuestion > 100
      ) {
        return `${prefix}: Invalid marks.`;
      }

      const key = getRandomRuleKey(rule);

      if (usedRules.has(key)) {
        return `${prefix}: Duplicate random rule.`;
      }

      usedRules.add(key);

      const available = getRandomRuleAvailability(rule, eligibleQuestions);

      if (rule.count > available) {
        return `${prefix}: Only ${available} matching questions are available.`;
      }
    }

    if (calculateRandomQuestionCount(form.randomRules) > 200) {
      return "Maximum 200 questions are allowed.";
    }

    if (calculateRandomMarks(form.randomRules) !== form.totalMarks) {
      return "Total marks do not match random rules.";
    }
  } else {
    return "Invalid question selection mode.";
  }

  if (!Number.isInteger(form.totalMarks) || form.totalMarks < 1 || form.totalMarks > 1000) {
    return "Total marks must be between 1 and 1000.";
  }

  return null;
};

export const validateAssessment = (
  form,
  questions,
  topics,
  levels,
  batches,
  students,
  enrollments,
) => {
  if (form.title.trim().length < 3) {
    return "Assessment title must contain at least 3 characters.";
  }

  if (form.title.trim().length > 150) {
    return "Assessment title is too long.";
  }

  if (!levels.some((level) => level.id === form.levelId && level.active === true)) {
    return "Please select an active level.";
  }

  if (form.description.length > 3000) {
    return "Description is too long.";
  }

  if (form.instructions.length > 5000) {
    return "Instructions are too long.";
  }

  const audience = form.audience;

  const eligibleBatches = batches.filter(
    (batch) => batch.levelId === form.levelId && ["active", "upcoming"].includes(batch.status),
  );

  const eligibleBatchIds = new Set(eligibleBatches.map((batch) => batch.id));

  const eligibleStudentIds = new Set(
    enrollments
      .filter(
        (enrollment) =>
          enrollment.levelId === form.levelId &&
          enrollment.status === "enrolled" &&
          eligibleBatchIds.has(enrollment.batchId),
      )
      .map((enrollment) => enrollment.studentUid),
  );

  const activeStudentIds = new Set(
    students
      .filter((student) => student.active === true && eligibleStudentIds.has(student.id))
      .map((student) => student.id),
  );

  if (audience.type === "all") {
    if (audience.batchIds.length || audience.studentIds.length) {
      return "Invalid audience configuration.";
    }
  } else if (audience.type === "batches") {
    if (!audience.batchIds.length) {
      return "Please select at least one batch.";
    }

    if (
      audience.batchIds.length > 200 ||
      audience.studentIds.length ||
      audience.batchIds.some((id) => !eligibleBatchIds.has(id))
    ) {
      return "Invalid batch selection.";
    }
  } else if (audience.type === "students") {
    if (!audience.studentIds.length) {
      return "Please select at least one student.";
    }

    if (
      audience.studentIds.length > 200 ||
      audience.batchIds.length ||
      audience.studentIds.some((id) => !activeStudentIds.has(id))
    ) {
      return "Invalid student selection.";
    }
  } else {
    return "Please select a valid audience.";
  }

  const questionError = validateQuestionSelection(form, questions, topics);

  if (questionError) return questionError;

  if (form.submissionMode === "photo" && !form.instructions.trim()) {
    return "Homework instructions are required.";
  }

  if (!Number.isInteger(form.totalMarks) || form.totalMarks < 1 || form.totalMarks > 1000) {
    return "Total marks must be between 1 and 1000.";
  }

  if (
    !Number.isInteger(form.passingMarks) ||
    form.passingMarks < 0 ||
    form.passingMarks > form.totalMarks
  ) {
    return "Invalid passing marks.";
  }

  if (!form.startAt || !form.endAt) {
    return "Please select the assessment schedule.";
  }

  const startTime = new Date(form.startAt).getTime();
  const endTime = new Date(form.endAt).getTime();

  if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime <= startTime) {
    return "Deadline must be after the start time.";
  }

  const settings = form.settings;

  if (
    !Number.isInteger(settings.maxAttempts) ||
    settings.maxAttempts < 1 ||
    settings.maxAttempts > 10
  ) {
    return "Maximum attempts must be between 1 and 10.";
  }

  if (settings.durationMinutes !== null) {
    if (
      !Number.isInteger(settings.durationMinutes) ||
      settings.durationMinutes < 1 ||
      settings.durationMinutes > 300
    ) {
      return "Duration must be between 1 and 300 minutes.";
    }

    if (settings.durationMinutes * 60_000 > endTime - startTime) {
      return "Timer cannot exceed the assessment schedule.";
    }
  }

  if (["test", "exam"].includes(form.type)) {
    if (settings.durationMinutes === null) {
      return "Tests and examinations require a timer.";
    }

    if (settings.maxAttempts !== 1) {
      return "Only one attempt is allowed.";
    }

    if (settings.instantFeedback) {
      return "Instant feedback is not allowed.";
    }

    if (!settings.antiCheating) {
      return "Anti-cheating protection must be enabled.";
    }
  }

  if (form.type === "homework") {
    if (settings.durationMinutes !== null || settings.antiCheating || settings.instantFeedback) {
      return "Invalid homework settings.";
    }
  }

  return null;
};
