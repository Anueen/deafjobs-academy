import { z } from "zod";

import {
  ASSESSMENT_TYPES,
  QUESTION_MODES,
  AUDIENCE_TYPES,
  SUBMISSION_MODES,
} from "../constants/assessmentTypes";

const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);

const uniqueIds = z
  .array(idSchema)
  .max(200)
  .refine((ids) => new Set(ids).size === ids.length, "Duplicate IDs are not allowed");

const audienceSchema = z
  .object({
    type: z.enum(AUDIENCE_TYPES),

    batchIds: uniqueIds.default([]),

    studentIds: uniqueIds.default([]),
  })
  .strict();

const settingsSchema = z
  .object({
    durationMinutes: z.number().int().min(1).max(300).nullable().default(null),

    maxAttempts: z.number().int().min(1).max(10).default(1),

    shuffleQuestions: z.boolean().default(false),

    shuffleOptions: z.boolean().default(false),

    instantFeedback: z.boolean().default(false),

    antiCheating: z.boolean().default(false),
  })
  .strict();

const randomRuleSchema = z
  .object({
    topicId: idSchema,

    difficulty: z.enum(["easy", "medium", "hard"]),

    count: z.number().int().min(1).max(100),

    marksPerQuestion: z.number().int().min(1).max(100),
  })
  .strict();

export const assessmentSchema = z
  .object({
    type: z.enum(ASSESSMENT_TYPES),

    title: z.string().trim().min(3).max(150),

    description: z.string().trim().max(3000).default(""),

    instructions: z.string().trim().max(5000).default(""),

    levelId: z.enum(["level-1", "level-2", "level-3"]),

    audience: audienceSchema,

    submissionMode: z.enum(SUBMISSION_MODES).default("online"),

    questionMode: z.enum(QUESTION_MODES).default("fixed"),

    questionIds: uniqueIds.default([]),

    randomRules: z.array(randomRuleSchema).max(50).default([]),

    totalMarks: z.number().int().min(1).max(1000),

    passingMarks: z.number().int().min(0),

    startAt: z.iso.datetime({
      offset: true,
    }),

    endAt: z.iso.datetime({
      offset: true,
    }),

    settings: settingsSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    const addError = (path: string[], message: string) => {
      ctx.addIssue({
        code: "custom",
        path,
        message,
      });
    };

    // DATE VALIDATION

    if (new Date(data.endAt).getTime() <= new Date(data.startAt).getTime()) {
      addError(["endAt"], "End date must be after start date");
    }

    // MARKS VALIDATION

    if (data.passingMarks > data.totalMarks) {
      addError(["passingMarks"], "Passing marks cannot exceed total marks");
    }

    // AUDIENCE VALIDATION

    if (data.audience.type === "batches" && data.audience.batchIds.length === 0) {
      addError(["audience", "batchIds"], "Select at least one batch");
    }

    if (data.audience.type === "students" && data.audience.studentIds.length === 0) {
      addError(["audience", "studentIds"], "Select at least one student");
    }

    if (data.audience.type !== "batches" && data.audience.batchIds.length > 0) {
      addError(["audience", "batchIds"], "Batch selection is not applicable");
    }

    if (data.audience.type !== "students" && data.audience.studentIds.length > 0) {
      addError(["audience", "studentIds"], "Student selection is not applicable");
    }

    // PHOTO SUBMISSION

    if (data.submissionMode === "photo") {
      if (data.type !== "homework") {
        addError(["submissionMode"], "Photo submission is only available for homework");
      }

      if (
        data.questionIds.length > 0 ||
        data.randomRules.length > 0 ||
        data.questionMode !== "fixed"
      ) {
        addError(["questionIds"], "Photo homework cannot contain online questions");
      }

      if (!data.instructions.trim()) {
        addError(["instructions"], "Homework instructions are required");
      }
    }

    // FIXED QUESTIONS

    if (data.submissionMode === "online" && data.questionMode === "fixed") {
      if (data.questionIds.length === 0) {
        addError(["questionIds"], "Select at least one question");
      }

      if (data.randomRules.length > 0) {
        addError(["randomRules"], "Random rules are not allowed in fixed mode");
      }
    }

    // RANDOM QUESTIONS

    if (data.questionMode === "random") {
      if (data.type === "homework") {
        addError(["questionMode"], "Homework cannot use random questions");
      }

      if (data.questionIds.length > 0) {
        addError(["questionIds"], "Fixed questions are not allowed in random mode");
      }

      if (data.randomRules.length === 0) {
        addError(["randomRules"], "Add at least one random question rule");
      }

      const calculatedMarks = data.randomRules.reduce(
        (total, rule) => total + rule.count * rule.marksPerQuestion,
        0,
      );

      if (calculatedMarks !== data.totalMarks) {
        addError(["totalMarks"], "Total marks must match random question rules");
      }

      const totalQuestions = data.randomRules.reduce((total, rule) => total + rule.count, 0);

      if (totalQuestions > 200) {
        addError(["randomRules"], "Maximum 200 questions per assessment");
      }
    }

    // TEST AND EXAM SECURITY

    if (data.type === "test" || data.type === "exam") {
      if (data.settings.durationMinutes === null) {
        addError(["settings", "durationMinutes"], "Duration is required for tests and exams");
      }

      if (data.settings.maxAttempts !== 1) {
        addError(["settings", "maxAttempts"], "Only one attempt is allowed");
      }

      if (data.settings.instantFeedback) {
        addError(["settings", "instantFeedback"], "Instant feedback is not allowed");
      }

      if (!data.settings.antiCheating) {
        addError(["settings", "antiCheating"], "Anti-cheating must be enabled");
      }
    }

    // HOMEWORK SETTINGS

    if (data.type === "homework") {
      if (
        data.settings.durationMinutes !== null ||
        data.settings.antiCheating ||
        data.settings.instantFeedback
      ) {
        addError(
          ["settings"],
          "Timer, anti-cheating and instant feedback are not available for homework",
        );
      }
    }

    // TIMER AND SCHEDULE

    if (data.settings.durationMinutes !== null) {
      const availableMinutes =
        (new Date(data.endAt).getTime() - new Date(data.startAt).getTime()) / 60000;

      if (data.settings.durationMinutes > availableMinutes) {
        addError(["settings", "durationMinutes"], "Duration exceeds the assessment schedule");
      }
    }
  });

export type AssessmentInput = z.infer<typeof assessmentSchema>;
