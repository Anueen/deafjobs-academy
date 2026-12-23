export const GRADING_STATUS = {
  pending: {
    label: "Pending",
    color:
      "bg-amber-100 text-amber-700",
  },

  manual_review: {
    label: "Manual Review",
    color:
      "bg-blue-100 text-blue-700",
  },

  graded: {
    label: "Graded",
    color:
      "bg-green-100 text-green-700",
  },
};

export const SUBMISSION_TYPES = {
  assignment: "Assignment",
  homework: "Homework",
  test: "Test",
  exam: "Examination",
};

export function formatSubmissionDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
