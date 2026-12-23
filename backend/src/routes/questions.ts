import { Hono } from "hono";
import { z } from "zod";
import type { Env } from "../types/env";

import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { bodyLimit } from "hono/body-limit";
import { questionSchema, type QuestionInput } from "../validators/questionSchema";
import {
  getDocument,
  createDocumentsAtomic,
  updateDocumentsAtomic,
  updateDocument,
  FirestoreError,
} from "../services/firestoreAdmin";
import {
  prepareQuestionDocuments,
  exportQuestionDocuments,
  QuestionExportError,
} from "../services/questionService";
import {
  validateDuplicateQuestions,
  createQuestionFingerprint,
} from "../services/questionDuplicateService";
const questions = new Hono<Env>();
const questionExportSchema = z
  .object({
    questionIds: z
      .array(z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/))
      .min(1)
      .max(100),
  })
  .strict();
// TEACHER ACCESS ONLY
questions.use("*", authMiddleware, requireRole("teacher"));

type FirestoreDocument = {
  fields?: Record<
    string,
    {
      stringValue?: string;
      booleanValue?: boolean;
    }
  >;
};

// CREATE QUESTION
questions.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);

  const result = questionSchema.safeParse(body);

  // VALIDATE QUESTION
  if (!result.success) {
    return c.json(
      {
        success: false,
        message: "Invalid question details",

        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
      400,
    );
  }

  const data = result.data;

  try {
    // VERIFY LEVEL AND TOPIC
    const [level, topic] = await Promise.all([
      getDocument<FirestoreDocument>(c.env, "levels", data.levelId),

      getDocument<FirestoreDocument>(c.env, "topics", data.topicId),
    ]);

    // CHECK LEVEL
    if (level.fields?.active?.booleanValue !== true) {
      return c.json(
        {
          success: false,
          message: "Selected level is inactive",
        },
        400,
      );
    }

    // CHECK TOPIC
    if (topic.fields?.active?.booleanValue !== true) {
      return c.json(
        {
          success: false,
          message: "Selected topic is inactive",
        },
        400,
      );
    }

    // VERIFY TOPIC BELONGS TO LEVEL
    if (topic.fields?.levelId?.stringValue !== data.levelId) {
      return c.json(
        {
          success: false,
          message: "Topic does not belong to selected level",
        },
        400,
      );
    }

    // GENERATE UNIQUE QUESTION ID
    const questionId = crypto.randomUUID();

    // PREPARE QUESTION AND PRIVATE ANSWERS
    const { question, answer } = prepareQuestionDocuments(data, questionId, c.get("uid"));

    // SAVE BOTH DOCUMENTS ATOMICALLY
    await createDocumentsAtomic(c.env, [
      {
        collection: "questions",
        id: questionId,
        data: question,
      },
      {
        collection: "questionAnswers",
        id: questionId,
        data: answer,
      },
    ]);

    return c.json(
      {
        success: true,
        message: "Question created successfully",

        questionId,
        type: data.type,
        gradingMode: question.gradingMode,
      },
      201,
    );
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Level or topic not found",
        },
        404,
      );
    }

    console.error("Question creation failed", error);

    return c.json(
      {
        success: false,
        message: "Unable to create question",
      },
      500,
    );
  }
});
// GET QUESTION WITH PRIVATE ANSWER KEY
questions.get("/:id", async (c) => {
  const questionId = c.req.param("id");

  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(questionId)) {
    return c.json(
      {
        success: false,
        message: "Invalid question ID",
      },
      400,
    );
  }

  try {
    const [question, answer] = await Promise.all([
      getDocument(c.env, "questions", questionId),

      getDocument(c.env, "questionAnswers", questionId),
    ]);

    return c.json({
      success: true,
      questionId,
      question,
      answer,
    });
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Question or answer key not found",
        },
        404,
      );
    }

    console.error("Question retrieval failed");

    return c.json(
      {
        success: false,
        message: "Unable to retrieve question",
      },
      500,
    );
  }
});
const questionIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);

type StoredQuestion = {
  updateTime?: string;

  fields?: {
    version?: {
      integerValue?: string;
    };

    createdBy?: {
      stringValue?: string;
    };

    createdAt?: {
      timestampValue?: string;
    };
  };
};

// UPDATE QUESTION
questions.put("/:id", async (c) => {
  const id = questionIdSchema.safeParse(c.req.param("id"));

  if (!id.success) {
    return c.json(
      {
        success: false,
        message: "Invalid question ID",
      },
      400,
    );
  }

  const body = await c.req.json().catch(() => null);
  const result = questionSchema.safeParse(body);

  if (!result.success) {
    return c.json(
      {
        success: false,
        message: "Invalid question details",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
      400,
    );
  }

  try {
    const data = result.data;

    const [existing, level, topic] = await Promise.all([
      getDocument<StoredQuestion>(c.env, "questions", id.data),

      getDocument<FirestoreDocument>(c.env, "levels", data.levelId),

      getDocument<FirestoreDocument>(c.env, "topics", data.topicId),
    ]);

    if (
      level.fields?.active?.booleanValue !== true ||
      topic.fields?.active?.booleanValue !== true ||
      topic.fields?.levelId?.stringValue !== data.levelId
    ) {
      return c.json(
        {
          success: false,
          message: "Invalid or inactive level/topic",
        },
        400,
      );
    }

    const version = Number(existing.fields?.version?.integerValue ?? 1) + 1;

    const createdBy = existing.fields?.createdBy?.stringValue || c.get("uid");

    const createdAt = existing.fields?.createdAt?.timestampValue
      ? new Date(existing.fields.createdAt.timestampValue)
      : new Date();

    const { question, answer } = prepareQuestionDocuments(data, id.data, createdBy);

    await updateDocumentsAtomic(c.env, [
      {
        collection: "questions",
        id: id.data,
        updateTime: existing.updateTime,
        data: {
          ...question,
          version,
          createdAt,
          updatedAt: new Date(),
        },
      },
      {
        collection: "questionAnswers",
        id: id.data,
        data: {
          ...answer,
          version,
          createdAt,
          updatedAt: new Date(),
        },
      },
    ]);

    return c.json({
      success: true,
      message: "Question updated successfully",
      questionId: id.data,
      version,
    });
  } catch (error) {
    console.error("Update question error:", error);

    if (error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Question, level or topic not found",
        },
        404,
      );
    }

    return c.json(
      {
        success: false,
        message: "Unable to update question",
      },
      500,
    );
  }
});

// ENABLE / DISABLE QUESTION
questions.patch("/:id/status", async (c) => {
  const id = questionIdSchema.safeParse(c.req.param("id"));

  const body = await c.req.json().catch(() => null);

  const result = z
    .object({
      active: z.boolean(),
    })
    .strict()
    .safeParse(body);

  if (!id.success || !result.success) {
    return c.json(
      {
        success: false,
        message: "Invalid question status",
      },
      400,
    );
  }

  try {
    await updateDocument(c.env, "questions", id.data, {
      active: result.data.active,
      updatedAt: new Date(),
    });

    return c.json({
      success: true,
      message: result.data.active
        ? "Question enabled successfully"
        : "Question disabled successfully",
    });
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Question not found",
        },
        404,
      );
    }

    console.error("Question status error:", error);

    return c.json(
      {
        success: false,
        message: "Unable to update question status",
      },
      500,
    );
  }
});
questions.post(
  "/bulk/import",
  bodyLimit({
    maxSize: 2 * 1024 * 1024,
    onError: (c) =>
      c.json(
        {
          success: false,
          message: "Import request is too large",
        },
        413,
      ),
  }),
  async (c) => {
    const body = await c.req.json().catch(() => null);

    const bulkSchema = z
      .object({
        questions: z.array(z.unknown()).min(1).max(100),
      })
      .strict();

    const result = bulkSchema.safeParse(body);

    if (!result.success) {
      return c.json(
        {
          success: false,
          message: "Import must contain between 1 and 100 questions",
        },
        400,
      );
    }

    const validatedQuestions: QuestionInput[] = [];

    const errors: {
      row: number;
      message: string;
    }[] = [];

    // VALIDATE ALL QUESTIONS
    result.data.questions.forEach((item, index) => {
      const parsed = questionSchema.safeParse(item);

      if (!parsed.success) {
        errors.push({
          row: index + 1,
          message: parsed.error.issues
            .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
            .join("; "),
        });

        return;
      }

      validatedQuestions.push(parsed.data);
    });

    if (errors.length > 0) {
      return c.json(
        {
          success: false,
          message: "Question validation failed",
          errors,
        },
        400,
      );
    }

    try {
      // VALIDATE LEVELS AND TOPICS
      const levelIds = [...new Set(validatedQuestions.map((item) => item.levelId))];

      const topicIds = [...new Set(validatedQuestions.map((item) => item.topicId))];

      const levels = new Map<string, FirestoreDocument>();
      const topics = new Map<string, FirestoreDocument>();

      await Promise.all(
        levelIds.map(async (id) => {
          levels.set(id, await getDocument<FirestoreDocument>(c.env, "levels", id));
        }),
      );

      await Promise.all(
        topicIds.map(async (id) => {
          topics.set(id, await getDocument<FirestoreDocument>(c.env, "topics", id));
        }),
      );

      validatedQuestions.forEach((item, index) => {
        const level = levels.get(item.levelId);
        const topic = topics.get(item.topicId);

        if (
          level?.fields?.active?.booleanValue !== true ||
          topic?.fields?.active?.booleanValue !== true ||
          topic?.fields?.levelId?.stringValue !== item.levelId
        ) {
          errors.push({
            row: index + 1,
            message: "Invalid or inactive level/topic",
          });
        }
      });

      if (errors.length > 0) {
        return c.json(
          {
            success: false,
            message: "Level or topic validation failed",
            errors,
          },
          400,
        );
      }

      // CHECK DUPLICATE QUESTIONS
      const duplicateErrors = await validateDuplicateQuestions(c.env, validatedQuestions);

      if (duplicateErrors.length > 0) {
        return c.json(
          {
            success: false,

            code: "DUPLICATE_QUESTIONS",

            message: `${duplicateErrors.length} duplicate question(s) detected. No questions were imported.`,

            errors: duplicateErrors,
          },
          409,
        );
      }

      // PREPARE DOCUMENTS

      const operationGroups = await Promise.all(
        validatedQuestions.map(async (item) => {
          const id = crypto.randomUUID();

          const { question, answer } = prepareQuestionDocuments(item, id, c.get("uid"));

          const fingerprint = await createQuestionFingerprint(question);

          return [
            {
              collection: "questions",
              id,
              data: question,
            },
            {
              collection: "questionAnswers",
              id,
              data: answer,
            },
            {
              collection: "questionImportFingerprints",
              id: fingerprint,

              data: {
                questionId: id,
                levelId: item.levelId,
                topicId: item.topicId,
                createdAt: new Date(),
              },
            },
          ];
        }),
      );

      const operations = operationGroups.flat();

      // SAVE ALL DOCUMENTS ATOMICALLY
      await createDocumentsAtomic(c.env, operations);

      return c.json(
        {
          success: true,
          message: `${validatedQuestions.length} questions imported successfully`,
          imported: validatedQuestions.length,
        },
        201,
      );
    } catch (error) {
      console.error("Bulk import error:", error);
      if (error instanceof FirestoreError && [409, 412].includes(error.status)) {
        return c.json(
          {
            success: false,

            code: "IMPORT_CONFLICT",

            message:
              "An import conflict occurred. Refresh the Question Bank and check for existing questions before retrying.",
          },
          409,
        );
      }
      if (error instanceof FirestoreError && error.status === 404) {
        return c.json(
          {
            success: false,
            message: "One or more levels/topics do not exist",
          },
          400,
        );
      }

      return c.json(
        {
          success: false,
          message: "Unable to import questions",
        },
        500,
      );
    }
  },
);
export default questions;
