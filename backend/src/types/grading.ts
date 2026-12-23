import type {
  GradingStatus,
  ResultStatus,
  ResultOutcome,
} from "../constants/grading";

export type QuestionGrade = {
  questionId: string;

  gradingMode: "automatic" | "manual";

  maxMarks: number;

  obtainedMarks: number | null;

  isCorrect: boolean | null;

  feedback: string;

  graded: boolean;
};

export type GradingSummary = {
  questionCount: number;

  automaticQuestionCount: number;

  manualQuestionCount: number;

  gradedQuestionCount: number;

  pendingQuestionCount: number;

  automaticMarks: number;

  manualMarks: number;

  obtainedMarks: number | null;

  totalMarks: number;

  passingMarks: number;

  percentage: number | null;

  outcome: ResultOutcome | null;

  gradingStatus: GradingStatus;
};

export type AssessmentResult = {
  submissionId: string;

  assessmentId: string;

  publicationId: string;

  studentUid: string;

  assessmentType:
    | "assignment"
    | "homework"
    | "test"
    | "exam";

  attemptNumber: number;

  obtainedMarks: number;

  totalMarks: number;

  passingMarks: number;

  percentage: number;

  outcome: ResultOutcome;

  remarks: string;

  status: ResultStatus;

  gradedBy: string | null;

  gradedAt: Date;

  publishedBy: string | null;

  publishedAt: Date | null;

  createdAt: Date;

  updatedAt: Date;
};
