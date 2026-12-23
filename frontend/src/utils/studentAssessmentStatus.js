export function getAssessmentStatus(assessment) {
  const { completionStatus, availability } = assessment;

  if (completionStatus === "awaiting_submission") {
    return "awaiting_submission";
  }

  if (completionStatus === "in_progress") {
    return "in_progress";
  }

  if (completionStatus === "completed" || assessment.submittedAttempts > 0) {
    return "completed";
  }

  if (completionStatus === "missed") {
    return "missed";
  }

  return availability;
}

export function isPendingTask(assessment) {
  const status = getAssessmentStatus(assessment);

  return ["available", "in_progress"].includes(status);
}

export function isCompletedTask(assessment) {
  return getAssessmentStatus(assessment) === "completed";
}

export function getAssessmentAction(assessment) {
  const status = getAssessmentStatus(assessment);

  if (status === "in_progress") {
    return "Continue Task";
  }

  if (status === "completed") {
    return assessment.canViewResult ? "View Results" : "View Submission";
  }

  if (status === "awaiting_submission") {
    return "Check Submission";
  }

  if (status === "available") {
    return "Start Task";
  }

  return "View Details";
}

export function getResultStatusLabel(assessment) {
  switch (assessment.resultStatus) {
    case "published":
      return "Result Published";

    case "manual_review":
      return "Under Review";

    case "awaiting_publication":
      return "Awaiting Result";

    case "pending_grading":
      return "Pending Grading";

    default:
      return "Result Pending";
  }
}
