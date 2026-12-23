import ExcelJS from "exceljs";

const MAX_QUESTIONS = 100;
const MAX_FILE_SIZE = 1024 * 1024;

const QUESTION_TYPES = [
  "mcq",
  "multiple_select",
  "fill_blank",
  "true_false",
  "matching",
  "word_conversion",
  "picture_identification",
  "word_ordering",
  "short_answer",
  "sentence_correction",
  "paragraph",
  "picture_description",
];

const COLUMNS = [
  { header: "Level ID", key: "levelId", width: 18 },
  { header: "Topic ID", key: "topicId", width: 24 },
  { header: "Type", key: "type", width: 24 },
  { header: "Instruction", key: "instruction", width: 38 },
  { header: "Question", key: "question", width: 50 },
  { header: "Difficulty", key: "difficulty", width: 15 },
  { header: "Marks", key: "marks", width: 12 },
  { header: "Active", key: "active", width: 12 },
  { header: "Image URL", key: "imageUrl", width: 35 },
  { header: "Explanation", key: "explanation", width: 35 },
  { header: "Option A", key: "optionA", width: 22 },
  { header: "Option B", key: "optionB", width: 22 },
  { header: "Option C", key: "optionC", width: 22 },
  { header: "Option D", key: "optionD", width: 22 },
  { header: "Correct Answer", key: "correctAnswer", width: 25 },
  { header: "Model Answer", key: "modelAnswer", width: 45 },
  { header: "Min Words", key: "minWords", width: 15 },
  { header: "Max Words", key: "maxWords", width: 15 },
  { header: "Options JSON", key: "optionsJson", width: 45 },
  { header: "Sequence JSON", key: "sequenceJson", width: 45 },
  { header: "Left Options JSON", key: "leftOptionsJson", width: 45 },
  { header: "Right Options JSON", key: "rightOptionsJson", width: 45 },
  { header: "Correct Pairs JSON", key: "correctPairsJson", width: 45 },
  { header: "Words JSON", key: "wordsJson", width: 45 },
  { header: "Correct Answers JSON", key: "correctAnswersJson", width: 45 },
  { header: "Correct Order JSON", key: "correctOrderJson", width: 35 },
];

const text = (value) => String(value ?? "").trim();

/* BOOLEAN PARSER */

function parseBoolean(value, fallback) {
  const normalized = text(value).toLowerCase();

  if (!normalized && fallback !== undefined) {
    return fallback;
  }

  if (normalized === "true") return true;
  if (normalized === "false") return false;

  throw new Error("Expected TRUE or FALSE");
}

/* NUMBER PARSER */

function parseInteger(value, field, fallback, min, max) {
  const normalized = text(value);

  const number = normalized ? Number(normalized) : fallback;

  if (!Number.isInteger(number) || number < min || number > max) {
    throw new Error(`${field} must be an integer between ${min} and ${max}`);
  }

  return number;
}

/* JSON PARSER */

function parseJson(value, field, fallback) {
  const normalized = text(value);

  if (!normalized) {
    if (fallback !== undefined) {
      return fallback;
    }

    throw new Error(`${field} is required`);
  }

  try {
    return JSON.parse(normalized);
  } catch {
    throw new Error(`${field} contains invalid JSON`);
  }
}

function parseArray(value, field, fallback) {
  const result = parseJson(value, field, fallback);

  if (!Array.isArray(result)) {
    throw new Error(`${field} must contain a JSON array`);
  }

  return result;
}

const stringify = (value) => (value === undefined || value === null ? "" : JSON.stringify(value));

/* SIMPLE OPTIONS */

function createOptions(row) {
  if (text(row.optionsJson)) {
    return parseArray(row.optionsJson, "Options JSON");
  }

  return [row.optionA, row.optionB, row.optionC, row.optionD]
    .map((value, index) => ({
      id: String.fromCharCode(65 + index),
      text: text(value),
    }))
    .filter((option) => option.text);
}

function parseCorrectAnswer(row) {
  const answer = text(row.correctAnswer);

  if (!answer) {
    throw new Error("Correct Answer is required");
  }

  // Preserve custom option IDs when using JSON.
  return text(row.optionsJson) ? answer : answer.toUpperCase();
}

/* EXCEL ROW TO QUESTION PAYLOAD */

function mapExcelQuestion(row) {
  const type = text(row.type).toLowerCase();

  if (!QUESTION_TYPES.includes(type)) {
    throw new Error(`Unsupported question type: ${type}`);
  }

  const levelId = text(row.levelId);
  const topicId = text(row.topicId);
  const instruction = text(row.instruction);

  if (!levelId || !topicId || !instruction) {
    throw new Error("Level ID, Topic ID and Instruction are required");
  }

  const difficulty = text(row.difficulty).toLowerCase() || "easy";

  if (!["easy", "medium", "hard"].includes(difficulty)) {
    throw new Error("Invalid difficulty");
  }

  const base = {
    levelId,
    topicId,
    type,
    instruction,
    question: text(row.question),
    difficulty,

    marks: parseInteger(row.marks, "Marks", 1, 1, 100),

    active: parseBoolean(row.active, false),
    imageUrl: text(row.imageUrl) || null,
    explanation: text(row.explanation),
  };

  switch (type) {
    /* SINGLE CHOICE */

    case "mcq":
    case "picture_identification":
      return {
        ...base,
        options: createOptions(row),
        correctAnswer: parseCorrectAnswer(row),
      };

    /* MULTIPLE SELECTION */

    case "multiple_select":
      return {
        ...base,
        options: createOptions(row),

        correctAnswers: text(row.correctAnswersJson)
          ? parseArray(row.correctAnswersJson, "Correct Answers JSON")
          : text(row.correctAnswer)
              .split("|")
              .map((answer) =>
                text(row.optionsJson) ? answer.trim() : answer.trim().toUpperCase(),
              )
              .filter(Boolean),
      };

    /* FILL IN THE BLANKS */

    case "fill_blank": {
      const options = createOptions(row);

      return {
        ...base,

        sequence: parseArray(row.sequenceJson, "Sequence JSON"),

        ...(options.length > 0 ? { options } : {}),

        correctAnswers: parseArray(row.correctAnswersJson, "Correct Answers JSON"),
      };
    }

    /* TRUE OR FALSE */

    case "true_false":
      return {
        ...base,
        correctAnswer: parseBoolean(row.correctAnswer),
      };

    /* MATCHING */

    case "matching":
      return {
        ...base,

        leftOptions: parseArray(row.leftOptionsJson, "Left Options JSON"),

        rightOptions: parseArray(row.rightOptionsJson, "Right Options JSON"),

        correctPairs: parseArray(row.correctPairsJson, "Correct Pairs JSON"),
      };

    /* WORD CONVERSION */

    case "word_conversion":
      return {
        ...base,

        words: parseArray(row.wordsJson, "Words JSON"),

        correctAnswers: parseArray(row.correctAnswersJson, "Correct Answers JSON"),
      };

    /* WORD ORDERING */

    case "word_ordering":
      return {
        ...base,

        words: parseArray(row.wordsJson, "Words JSON"),

        correctOrder: parseArray(row.correctOrderJson, "Correct Order JSON"),
      };

    /* MANUAL QUESTIONS */

    case "short_answer":
    case "sentence_correction":
    case "picture_description":
      return {
        ...base,
        modelAnswer: text(row.modelAnswer),
      };

    /* PARAGRAPH */

    case "paragraph": {
      const minWords = parseInteger(row.minWords, "Min Words", 20, 1, 1000);

      const maxWords = parseInteger(row.maxWords, "Max Words", 100, 1, 2000);

      if (maxWords < minWords) {
        throw new Error("Max Words must be greater than or equal to Min Words");
      }

      return {
        ...base,
        minWords,
        maxWords,
        modelAnswer: text(row.modelAnswer),
      };
    }

    default:
      throw new Error("Unsupported question type");
  }
}

/* QUESTION PAYLOAD TO EXCEL ROW */

function mapQuestionToExcel(question) {
  const row = {
    levelId: question.levelId,
    topicId: question.topicId,
    type: question.type,
    instruction: question.instruction,
    question: question.question || "",
    difficulty: question.difficulty,
    marks: question.marks,
    active: question.active === true,
    imageUrl: question.imageUrl || "",
    explanation: question.explanation || "",
    modelAnswer: question.modelAnswer || "",
    minWords: question.minWords ?? "",
    maxWords: question.maxWords ?? "",

    optionsJson: stringify(question.options),
    sequenceJson: stringify(question.sequence),
    leftOptionsJson: stringify(question.leftOptions),
    rightOptionsJson: stringify(question.rightOptions),
    correctPairsJson: stringify(question.correctPairs),
    wordsJson: stringify(question.words),
    correctAnswersJson: stringify(question.correctAnswers),
    correctOrderJson: stringify(question.correctOrder),
  };

  if (question.correctAnswer !== undefined) {
    row.correctAnswer = String(question.correctAnswer);
  }

  if (Array.isArray(question.options)) {
    question.options.slice(0, 4).forEach((option, index) => {
      const key = `option${String.fromCharCode(65 + index)}`;

      row[key] = option.text;
    });
  }

  return row;
}

/* WORKSHEET STYLING */

function styleWorksheet(worksheet) {
  worksheet.views = [
    {
      state: "frozen",
      xSplit: 3,
      ySplit: 1,
    },
  ];

  worksheet.getRow(1).height = 30;

  worksheet.getRow(1).eachCell((cell) => {
    cell.font = {
      bold: true,
      color: { argb: "FFFFFFFF" },
      size: 11,
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4338CA" },
    };

    cell.alignment = {
      vertical: "middle",
      horizontal: "left",
    };
  });

  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: {
      row: Math.max(1, worksheet.rowCount),
      column: worksheet.columnCount,
    },
  };

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    row.height = 28;

    row.eachCell((cell) => {
      cell.alignment = {
        vertical: "middle",
        wrapText: true,
      };

      cell.border = {
        bottom: {
          style: "thin",
          color: { argb: "FFE2E8F0" },
        },
      };

      if (rowNumber % 2 === 0) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }
    });
  });
}

/* DOWNLOAD WORKBOOK */

async function downloadWorkbook(workbook, filename) {
  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  try {
    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }
}

/* LEVEL REFERENCE SHEET */

function addLevelsSheet(workbook, levels) {
  const sheet = workbook.addWorksheet("Levels");

  sheet.columns = [
    { header: "Level ID", key: "id", width: 22 },
    { header: "Level Name", key: "name", width: 24 },
    { header: "Title", key: "title", width: 40 },
    { header: "Active", key: "active", width: 15 },
  ];

  levels.forEach((level) => {
    sheet.addRow({
      id: level.id,
      name: level.name,
      title: level.title,
      active: level.active === true,
    });
  });

  styleWorksheet(sheet);
}

/* TOPIC REFERENCE SHEET */

function addTopicsSheet(workbook, topics) {
  const sheet = workbook.addWorksheet("Topics");

  sheet.columns = [
    { header: "Topic ID", key: "id", width: 42 },
    { header: "Level ID", key: "levelId", width: 22 },
    { header: "Topic Name", key: "title", width: 45 },
    { header: "Active", key: "active", width: 15 },
  ];

  topics.forEach((topic) => {
    sheet.addRow({
      id: topic.id,
      levelId: topic.levelId,
      title: topic.title,
      active: topic.active === true,
    });
  });

  styleWorksheet(sheet);
}

/* INSTRUCTIONS SHEET */

function addInstructionsSheet(workbook) {
  const sheet = workbook.addWorksheet("Instructions");

  sheet.columns = [
    { header: "Field", key: "field", width: 32 },
    { header: "Instructions", key: "description", width: 100 },
  ];

  const instructions = [
    ["Questions", "Enter questions in the Questions worksheet."],
    ["Import Limit", "Maximum 100 questions per import."],
    ["File Size", "Maximum import file size is 1 MB."],
    ["Level ID", "Copy an active level ID from the Levels worksheet."],
    ["Topic ID", "Copy an active topic ID belonging to the selected level."],
    ["Type", QUESTION_TYPES.join(", ")],
    ["Difficulty", "easy, medium or hard."],
    ["Marks", "Integer between 1 and 100."],
    ["Active", "TRUE or FALSE. Default is FALSE."],
    ["Image URL", "HTTPS URL. Required for picture question types."],
    ["Single Choice", "Enter options A-D and the correct option ID."],
    ["Multiple Selection", "Separate correct option IDs with |, for example A|C."],
    ["True or False", "Correct Answer must be TRUE or FALSE."],
    ["Options JSON", 'Example: [{"id":"A","text":"Apple"},{"id":"B","text":"Ball"}]'],
    ["Sequence JSON", 'Example: ["A",null,"C",null,"E"]'],
    ["Correct Answers JSON", 'Fill blank example: ["B","D"]'],
    ["Left / Right Options JSON", "Use arrays of objects containing id and text."],
    [
      "Correct Pairs JSON",
      'Example: [{"leftId":"L1","rightId":"R1"},{"leftId":"L2","rightId":"R2"}]',
    ],
    ["Words JSON", 'Example: [{"id":"w1","text":"cat"},{"id":"w2","text":"dog"}]'],
    [
      "Word Conversion",
      'Correct Answers JSON: [{"wordId":"w1","answers":["cats"]},{"wordId":"w2","answers":["dogs"]}]',
    ],
    ["Correct Order JSON", 'Example: ["w2","w1"]'],
    ["Model Answer", "Expected answer for manual grading."],
    ["Paragraph", "Provide Min Words, Max Words and optional Model Answer."],
    ["Security", "This workbook may contain private answer keys. Teacher use only."],
    ["Formulas", "Use plain values. Excel formulas are not supported."],
  ];

  instructions.forEach(([field, description]) => {
    sheet.addRow({ field, description });
  });

  styleWorksheet(sheet);

  sheet.eachRow((row, index) => {
    if (index > 1) row.height = 42;
  });
}

/* SAMPLE QUESTIONS SHEET */

function addExamplesSheet(workbook, levels, topics) {
  const sheet = workbook.addWorksheet("Examples");

  sheet.columns = COLUMNS;

  const topic = topics.find(
    (item) =>
      item.active === true &&
      levels.some((level) => level.id === item.levelId && level.active === true),
  );

  const base = {
    levelId: topic?.levelId || "",
    topicId: topic?.id || "",
    difficulty: "easy",
    marks: 1,
    active: false,
  };

  const options = [
    { id: "A", text: "Apple" },
    { id: "B", text: "Ball" },
    { id: "C", text: "Cat" },
  ];

  const words = [
    { id: "w1", text: "cat" },
    { id: "w2", text: "dog" },
  ];

  const examples = [
    {
      ...base,
      type: "mcq",
      instruction: "Choose the correct answer.",
      question: "Which word starts with A?",
      options,
      correctAnswer: "A",
    },
    {
      ...base,
      type: "multiple_select",
      instruction: "Select all correct answers.",
      question: "Which are animals?",
      options: [
        { id: "A", text: "Cat" },
        { id: "B", text: "Table" },
        { id: "C", text: "Dog" },
      ],
      correctAnswers: ["A", "C"],
    },
    {
      ...base,
      type: "fill_blank",
      instruction: "Complete the alphabet.",
      sequence: ["A", null, "C", null, "E"],
      correctAnswers: ["B", "D"],
      marks: 2,
    },
    {
      ...base,
      type: "true_false",
      instruction: "Choose true or false.",
      question: "A is a vowel.",
      correctAnswer: true,
    },
    {
      ...base,
      type: "matching",
      instruction: "Match the words.",
      leftOptions: [
        { id: "L1", text: "A" },
        { id: "L2", text: "B" },
      ],
      rightOptions: [
        { id: "R1", text: "Apple" },
        { id: "R2", text: "Ball" },
      ],
      correctPairs: [
        { leftId: "L1", rightId: "R1" },
        { leftId: "L2", rightId: "R2" },
      ],
      marks: 2,
    },
    {
      ...base,
      type: "word_conversion",
      instruction: "Change singular nouns into plural.",
      words,
      correctAnswers: [
        { wordId: "w1", answers: ["cats"] },
        { wordId: "w2", answers: ["dogs"] },
      ],
      marks: 2,
    },
    {
      ...base,
      type: "picture_identification",
      instruction: "Identify the picture.",
      options,
      correctAnswer: "A",
      imageUrl: "",
    },
    {
      ...base,
      type: "word_ordering",
      instruction: "Arrange the words correctly.",
      words: [
        { id: "w1", text: "happy" },
        { id: "w2", text: "I" },
        { id: "w3", text: "am" },
      ],
      correctOrder: ["w2", "w3", "w1"],
    },
    {
      ...base,
      type: "short_answer",
      instruction: "Answer the question.",
      question: "What is your favourite fruit?",
      modelAnswer: "My favourite fruit is mango.",
    },
    {
      ...base,
      type: "sentence_correction",
      instruction: "Correct the sentence.",
      question: "She are happy.",
      modelAnswer: "She is happy.",
    },
    {
      ...base,
      type: "paragraph",
      instruction: "Write a short paragraph.",
      question: "My School",
      minWords: 20,
      maxWords: 100,
      marks: 5,
    },
    {
      ...base,
      type: "picture_description",
      instruction: "Describe the picture.",
      imageUrl: "",
      marks: 5,
    },
  ];

  examples.forEach((question) => {
    sheet.addRow(mapQuestionToExcel(question));
  });

  styleWorksheet(sheet);
}

/* DOWNLOAD EXCEL TEMPLATE */

export async function downloadQuestionExcelTemplate({ levels = [], topics = [] } = {}) {
  const workbook = new ExcelJS.Workbook();

  workbook.creator = "DeafJobs Academy";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Questions");

  sheet.columns = COLUMNS;

  styleWorksheet(sheet);

  addExamplesSheet(workbook, levels, topics);
  addLevelsSheet(workbook, levels);
  addTopicsSheet(workbook, topics);
  addInstructionsSheet(workbook);

  await downloadWorkbook(workbook, "DeafJobs-Question-Template.xlsx");
}

/* SAFE CELL READER */

function readCell(cell) {
  const value = cell.value;

  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (typeof value === "object") {
    if ("formula" in value || "sharedFormula" in value) {
      throw new Error("Excel formulas are not allowed");
    }

    if (Array.isArray(value.richText)) {
      return value.richText.map((item) => item.text).join("");
    }

    if ("hyperlink" in value) {
      return value.text || value.hyperlink;
    }
  }

  throw new Error("Unsupported Excel cell value");
}

/* READ EXCEL FILE */

export async function readQuestionExcel(file, { levels = [], topics = [] } = {}) {
  if (!file) {
    throw new Error("Please select an Excel file");
  }

  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    throw new Error("Only .xlsx files are supported");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Maximum Excel file size is 1 MB");
  }

  const workbook = new ExcelJS.Workbook();

  await workbook.xlsx.load(await file.arrayBuffer());

  const sheet = workbook.getWorksheet("Questions");

  if (!sheet) {
    throw new Error("Questions worksheet not found");
  }

  if (sheet.rowCount > MAX_QUESTIONS + 1) {
    throw new Error("Maximum 100 question rows are allowed");
  }

  if (sheet.columnCount > COLUMNS.length) {
    throw new Error("Unexpected Excel columns");
  }

  /* VALIDATE HEADERS */

  COLUMNS.forEach((column, index) => {
    const header = text(readCell(sheet.getRow(1).getCell(index + 1)));

    if (header !== column.header) {
      throw new Error(`Invalid column ${index + 1}. Expected "${column.header}"`);
    }
  });

  const questions = [];
  const errors = [];
  const rowNumbers = [];

  const levelMap = new Map(levels.map((level) => [level.id, level]));

  const topicMap = new Map(topics.map((topic) => [topic.id, topic]));

  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
    const excelRow = sheet.getRow(rowNumber);

    try {
      const row = {};

      COLUMNS.forEach((column, index) => {
        row[column.key] = readCell(excelRow.getCell(index + 1));
      });

      const isEmpty = Object.values(row).every((value) => text(value) === "");

      if (isEmpty) continue;

      const question = mapExcelQuestion(row);

      /* OPTIONAL LOCAL LEVEL VALIDATION */

      if (levels.length > 0) {
        const level = levelMap.get(question.levelId);

        if (!level || level.active !== true) {
          throw new Error("Invalid or inactive level");
        }
      }

      /* OPTIONAL LOCAL TOPIC VALIDATION */

      if (topics.length > 0) {
        const topic = topicMap.get(question.topicId);

        if (!topic || topic.active !== true) {
          throw new Error("Invalid or inactive topic");
        }

        if (topic.levelId !== question.levelId) {
          throw new Error("Topic does not belong to the selected level");
        }
      }

      questions.push(question);
      rowNumbers.push(rowNumber);
    } catch (error) {
      errors.push({
        row: rowNumber,
        message: error.message,
      });
    }
  }

  if (!questions.length && !errors.length) {
    throw new Error("No questions found in the Excel file");
  }

  return {
    questions,
    errors,
    rowNumbers,
    total: questions.length + errors.length,
    valid: questions.length,
    invalid: errors.length,
  };
}

/* EXPORT QUESTIONS WITH ANSWERS */

export async function exportQuestionsToExcel({ questions = [], levels = [], topics = [] } = {}) {
  if (!questions.length) {
    throw new Error("No questions available to export");
  }

  const workbook = new ExcelJS.Workbook();

  workbook.creator = "DeafJobs Academy";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Questions");

  sheet.columns = COLUMNS;

  questions.forEach((question) => {
    sheet.addRow(mapQuestionToExcel(question));
  });

  styleWorksheet(sheet);

  addLevelsSheet(workbook, levels);
  addTopicsSheet(workbook, topics);
  addInstructionsSheet(workbook);

  const date = new Date().toISOString().slice(0, 10);

  await downloadWorkbook(workbook, `DeafJobs-Questions-${date}.xlsx`);
}

/* EXPORT QUESTIONS TO JSON */

export function exportQuestionsToJSON({ questions = [] } = {}) {
  if (!questions.length) {
    throw new Error("No questions available to export");
  }

  const content = JSON.stringify(questions, null, 2);

  const blob = new Blob([content], {
    type: "application/json;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  const date = new Date().toISOString().slice(0, 10);

  try {
    link.href = url;

    link.download = `DeafJobs-Questions-${date}.json`;

    document.body.appendChild(link);

    link.click();
  } finally {
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }
}
