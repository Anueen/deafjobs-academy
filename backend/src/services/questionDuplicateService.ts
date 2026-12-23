import type { Env } from "../types/env";

import type { QuestionInput } from "../validators/questionSchema";

import { queryDocuments } from "./firestoreAdmin";

import { prepareQuestionDocuments } from "./questionService";

import { decodeFirestoreDocument, type FirestoreDocument } from "../utils/firestoreDecoder";

/* TYPES */

export type DuplicateQuestionError = {
  row: number;
  message: string;
  existingQuestionId?: string;
  duplicateOfRow?: number;
};

type QuestionContent = Record<string, unknown>;

/* NORMALIZE TEXT */

function normalizeText(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.normalize("NFC").trim().replace(/\s+/g, " ");
}

/* NORMALIZE OPTIONS */

function normalizeOptions(value: unknown, sort = true): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const options = value.map((item) => {
    if (typeof item === "string") {
      return normalizeText(item);
    }

    if (item && typeof item === "object") {
      return normalizeText(item.text);
    }

    return "";
  });

  return sort ? options.sort() : options;
}

/* NORMALIZE SEQUENCE */

function normalizeSequence(value: unknown): (string | null)[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => (item === null ? null : normalizeText(item)));
}

/* BUILD QUESTION SIGNATURE */

export function createQuestionSignature(question: QuestionContent): string {
  const content = {
    levelId: question.levelId,
    topicId: question.topicId,
    type: question.type,

    instruction: normalizeText(question.instruction),

    question: normalizeText(question.question),

    imageUrl: normalizeText(question.imageUrl),

    options: normalizeOptions(question.options),

    sequence: normalizeSequence(question.sequence),

    leftOptions: normalizeOptions(question.leftOptions),

    rightOptions: normalizeOptions(question.rightOptions),

    words: normalizeOptions(question.words),

    minWords: question.minWords ?? null,
    maxWords: question.maxWords ?? null,
  };

  return JSON.stringify(content);
}

/* CREATE SHA-256 FINGERPRINT */

export async function createQuestionFingerprint(question: QuestionContent): Promise<string> {
  const signature = createQuestionSignature(question);

  const buffer = new TextEncoder().encode(signature);

  const hash = await crypto.subtle.digest("SHA-256", buffer);

  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/* PREPARE IMPORT CONTENT */

function getImportContent(input: QuestionInput): QuestionContent {
  const { question } = prepareQuestionDocuments(
    input,
    "duplicate-validation",
    "duplicate-validation",
  );

  return question;
}

/* CHECK DUPLICATES */

export async function validateDuplicateQuestions(
  env: Env["Bindings"],
  questions: QuestionInput[],
): Promise<DuplicateQuestionError[]> {
  const errors: DuplicateQuestionError[] = [];

  const importedSignatures = new Map<string, number>();

  const incomingQuestions = questions.map((input, index) => ({
    row: index + 1,
    input,
    signature: createQuestionSignature(getImportContent(input)),
  }));

  /* CHECK DUPLICATES WITHIN FILE */

  for (const item of incomingQuestions) {
    const previousRow = importedSignatures.get(item.signature);

    if (previousRow !== undefined) {
      errors.push({
        row: item.row,

        duplicateOfRow: previousRow,

        message: `Duplicate question. Same content as question ${previousRow} in this file.`,
      });

      continue;
    }

    importedSignatures.set(item.signature, item.row);
  }

  /* AVOID DATABASE READS FOR INVALID FILES */

  if (errors.length > 0) {
    return errors;
  }

  /* GET RELEVANT TOPICS */

  const topicIds = [...new Set(questions.map((question) => question.topicId))];

  const existingSignatures = new Map<string, string>();

  /* FIRESTORE IN QUERY BATCHES */

  const BATCH_SIZE = 30;

  for (let index = 0; index < topicIds.length; index += BATCH_SIZE) {
    const batch = topicIds.slice(index, index + BATCH_SIZE);

    const documents = await queryDocuments<FirestoreDocument>(env, {
      from: [
        {
          collectionId: "questions",
        },
      ],

      where: {
        fieldFilter: {
          field: {
            fieldPath: "topicId",
          },

          op: "IN",

          value: {
            arrayValue: {
              values: batch.map((id) => ({
                stringValue: id,
              })),
            },
          },
        },
      },
    });

    for (const document of documents) {
      const question = decodeFirestoreDocument(document);

      const signature = createQuestionSignature(question);

      if (!existingSignatures.has(signature)) {
        existingSignatures.set(signature, question.id);
      }
    }
  }

  /* CHECK AGAINST EXISTING QUESTIONS */

  for (const item of incomingQuestions) {
    const existingQuestionId = existingSignatures.get(item.signature);

    if (existingQuestionId) {
      errors.push({
        row: item.row,

        existingQuestionId,

        message: "Duplicate question. Matching content already exists in the Question Bank.",
      });
    }
  }

  return errors.sort((first, second) => first.row - second.row);
}
