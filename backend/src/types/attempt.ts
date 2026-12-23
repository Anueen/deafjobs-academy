import type {
  AttemptStatus,
} from "../constants/attemptConstants";

import type {
  FirestoreFields,
} from "../services/firestoreAdmin";

export type AssessmentType =
  | "assignment"
  | "homework"
  | "test"
  | "exam";

export type AttemptData = {
  assessmentId: string;

  publicationId: string;

  studentUid: string;

  assessmentType: AssessmentType;

  attemptNumber: number;

  status: AttemptStatus;

  questionCount: number;

  totalMarks: number;

  passingMarks: number;

  answeredCount: number;

  durationMinutes: number | null;

  startedAt: Date;

  expiresAt: Date;

  submittedAt: Date | null;

  gradedAt: Date | null;

  createdAt: Date;

  updatedAt: Date;

  version: number;
};

export type AttemptCounter = {
  assessmentId: string;

  publicationId: string;

  studentUid: string;

  attemptsStarted: number;

  activeAttemptId: string | null;

  createdAt: Date;

  updatedAt: Date;
};

export type AttemptQuestion = {
  attemptId: string;

  assessmentId: string;

  publicationId: string;

  questionId: string;

  questionVersion: number;

  position: number;

  marks: number;

  content: FirestoreFields;

  createdAt: Date;
};

export type AttemptResponse = {
  attemptId: string;

  studentUid: string;

  questionId: string;

  response: FirestoreFields;

  revision: number;

  updatedAt: Date;
};
