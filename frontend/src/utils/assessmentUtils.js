export const calculateFixedMarks = (
  questionIds,
  questions,
) => {
  const questionMap = new Map(
    questions.map((question) => [
      question.id,
      question,
    ]),
  );

  return [...new Set(questionIds)].reduce(
    (total, id) =>
      total + Number(questionMap.get(id)?.marks ?? 0),
    0,
  );
};

export const calculateRandomMarks = (rules) => {
  return rules.reduce(
    (total, rule) =>
      total +
      Number(rule.count || 0) *
        Number(rule.marksPerQuestion || 0),
    0,
  );
};

export const calculateRandomQuestionCount = (rules) => {
  return rules.reduce(
    (total, rule) =>
      total + Number(rule.count || 0),
    0,
  );
};

export const getEligibleQuestions = (
  questions,
  levelId,
) => {
  return questions.filter(
    (question) =>
      question.active === true &&
      question.levelId === levelId,
  );
};

export const getRandomRuleKey = (rule) =>
  JSON.stringify([
    rule.topicId,
    rule.difficulty,
    Number(rule.marksPerQuestion),
  ]);

export const getRandomRuleAvailability = (
  rule,
  questions,
) => {
  return questions.filter(
    (question) =>
      question.topicId === rule.topicId &&
      question.difficulty === rule.difficulty &&
      Number(question.marks) ===
        Number(rule.marksPerQuestion),
  ).length;
};

export const createRandomRule = () => ({
  topicId: "",
  difficulty: "easy",
  count: 5,
  marksPerQuestion: 1,
});
