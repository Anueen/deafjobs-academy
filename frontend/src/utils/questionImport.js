import Papa from "papaparse";
import { readQuestionExcel } from "./questionExcel";
const MAX_QUESTIONS = 100;
const MAX_FILE_SIZE = 1024 * 1024;

const text = (value) => String(value ?? "").trim();

const parseBoolean = (value) => {
  const normalized = text(value).toLowerCase();

  if (normalized === "true") return true;
  if (normalized === "false") return false;

  throw new Error("Expected true or false");
};

const createOptions = (row) =>
  [row.optionA, row.optionB, row.optionC, row.optionD]
    .map((value, index) => ({
      id: String.fromCharCode(65 + index),
      text: text(value),
    }))
    .filter((option) => option.text);

const mapCSVQuestion = (row) => {
  const type = text(row.type).toLowerCase();

  const base = {
    levelId: text(row.levelId),
    topicId: text(row.topicId),
    type,
    instruction: text(row.instruction),
    question: text(row.question),
    difficulty: text(row.difficulty) || "easy",
    marks: Number(row.marks || 1),
    explanation: text(row.explanation),
    imageUrl: text(row.imageUrl) || null,
    active: text(row.active) ? parseBoolean(row.active) : false,
  };

  switch (type) {
    case "mcq":
    case "picture_identification":
      return {
        ...base,
        options: createOptions(row),
        correctAnswer: text(row.correctAnswer).toUpperCase(),
      };

    case "multiple_select":
      return {
        ...base,
        options: createOptions(row),
        correctAnswers: text(row.correctAnswer)
          .split("|")
          .map((item) => item.trim().toUpperCase())
          .filter(Boolean),
      };

    case "true_false":
      return {
        ...base,
        correctAnswer: parseBoolean(row.correctAnswer),
      };

    case "short_answer":
    case "sentence_correction":
    case "picture_description":
      return {
        ...base,
        modelAnswer: text(row.modelAnswer),
      };

    case "paragraph":
      return {
        ...base,
        minWords: Number(row.minWords || 20),
        maxWords: Number(row.maxWords || 100),
        modelAnswer: text(row.modelAnswer),
      };

    default:
      throw new Error(`Use JSON format for question type: ${type}`);
  }
};

export const parseQuestionFile = async (file, { levels = [], topics = [] } = {}) => {
  if (!file) {
    throw new Error("Please select a file");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Maximum file size is 1 MB");
  }

  const extension = file.name.split(".").pop().toLowerCase();

  let questions = [];

  /* EXCEL IMPORT */

  if (extension === "xlsx") {
    const result = await readQuestionExcel(file, {
      levels,
      topics,
    });

    if (result.errors.length > 0) {
      const details = result.errors
        .slice(0, 5)
        .map((error) => `Row ${error.row}: ${error.message}`)
        .join("\n");

      const remaining = result.errors.length - 5;

      throw new Error(
        `${result.errors.length} invalid Excel row(s).\n${details}${
          remaining > 0 ? `\nAnd ${remaining} more errors.` : ""
        }`,
      );
    }

    questions = result.questions;
  } else if (extension === "json") {

  /* JSON IMPORT */
    let parsed;

    try {
      parsed = JSON.parse(await file.text());
    } catch {
      throw new Error("Invalid JSON file");
    }

    questions = Array.isArray(parsed) ? parsed : parsed?.questions;

    if (!Array.isArray(questions)) {
      throw new Error("JSON must contain an array of questions");
    }

    questions = questions.map((item, index) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw new Error(`Question ${index + 1}: Invalid question object`);
      }

      return {
        ...item,
        active: item.active ?? false,
      };
    });
  } else if (extension === "csv") {

  /* CSV IMPORT */
    const content = await file.text();

    const parsed = Papa.parse(content, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (header) => header.trim(),
    });

    if (parsed.errors.length > 0) {
      throw new Error(parsed.errors[0].message);
    }

    questions = parsed.data.map((row, index) => {
      try {
        return mapCSVQuestion(row);
      } catch (error) {
        throw new Error(`Question ${index + 1}: ${error.message}`);
      }
    });
  } else {

  /* UNSUPPORTED FILE */
    throw new Error("Only Excel (.xlsx), JSON and CSV files are supported");
  }

  /* VALIDATE IMPORT LIMIT */

  if (questions.length === 0 || questions.length > MAX_QUESTIONS) {
    throw new Error("Import between 1 and 100 questions at a time");
  }

  return questions;
};
