import type {
  SecurityEventType,
  SecuritySeverity,
} from "../constants/security";

export interface SecurityEvent {
  attemptId: string;
  assessmentId: string;
  publicationId: string;
  studentUid: string;

  eventType: SecurityEventType;
  severity: SecuritySeverity;

  metadata: Record<
    string,
    string | number | boolean | null
  >;

  createdAt: string;
}

export interface SecuritySummary {
  attemptId: string;
  assessmentId: string;
  publicationId: string;
  studentUid: string;

  totalEvents: number;
  violationCount: number;

  lowSeverityCount: number;
  mediumSeverityCount: number;
  highSeverityCount: number;

  flaggedForReview: boolean;
  lastEventAt: string | null;
}
