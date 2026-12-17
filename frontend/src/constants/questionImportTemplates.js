export const jsonTemplate = [
  {
    levelId: "level-1",
    topicId: "l1-topic-01",
    type: "mcq",
    instruction: "Choose the correct letter.",
    question: "Which letter comes after A?",
    difficulty: "easy",
    marks: 1,
    imageUrl: null,
    active: false,
    explanation: "B comes after A.",
    options: [
      { id: "A", text: "B" },
      { id: "B", text: "C" },
      { id: "C", text: "D" },
      { id: "D", text: "E" },
    ],
    correctAnswer: "A",
  },
  {
    levelId: "level-1",
    topicId: "l1-topic-01",
    type: "fill_blank",
    instruction: "Complete the alphabet.",
    question: "",
    difficulty: "easy",
    marks: 2,
    imageUrl: null,
    active: false,
    explanation: "",
    sequence: ["A", null, "C", null, "E"],
    options: [
      { id: "A", text: "B" },
      { id: "B", text: "D" },
      { id: "C", text: "F" },
      { id: "D", text: "G" },
    ],
    correctAnswers: ["B", "D"],
  },
];

export const csvTemplate = [
  [
    "levelId",
    "topicId",
    "type",
    "instruction",
    "question",
    "difficulty",
    "marks",
    "optionA",
    "optionB",
    "optionC",
    "optionD",
    "correctAnswer",
    "modelAnswer",
    "imageUrl",
    "explanation",
    "minWords",
    "maxWords",
    "active",
  ].join(","),

  [
    "level-1",
    "l1-topic-01",
    "mcq",
    "Choose the correct letter",
    "Which letter comes after A?",
    "easy",
    "1",
    "B",
    "C",
    "D",
    "E",
    "A",
    "",
    "",
    "B comes after A",
    "",
    "",
    "false",
  ].join(","),
].join("\n");

export const downloadImportTemplate = (format) => {
  const isJSON = format === "json";

  const content = isJSON ? JSON.stringify(jsonTemplate, null, 2) : csvTemplate;

  const blob = new Blob([content], {
    type: isJSON ? "application/json" : "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = `question-template.${format}`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
