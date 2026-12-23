import type {
  AssessmentInput,
} from "../validators/assessmentSchema";

import type {
  FirestoreFields,
} from "../services/firestoreAdmin";

export type StoredAssessmentData =
  Omit<AssessmentInput, "startAt" | "endAt"> & {
    id: string;

    startAt: string;

    endAt: string;

    status:
      | "draft"
      | "published"
      | "closed"
      | "archived";

    version: number;

    createdBy: string;

    createdAt: string;

    updatedAt: string;

    publishedAt?: string;

    publishedBy?: string;

    publicationId?: string;
  };

export type PublishedQuestionSnapshot = {
  assessmentId: string;

  publicationId: string;

  questionId: string;

  questionVersion: number;

  position: number;

  topicId: string;

  difficulty: "easy" | "medium" | "hard";

  marks: number;

  content: FirestoreFields;
};

export type PublishedAnswerSnapshot = {
  assessmentId: string;

  publicationId: string;

  questionId: string;

  questionVersion: number;

  answer: FirestoreFields;
};

export type AssessmentAudienceSnapshot = {
  assessmentId: string;

  publicationId: string;

  studentUid: string;

  levelId: string;

  createdAt: Date;
};
