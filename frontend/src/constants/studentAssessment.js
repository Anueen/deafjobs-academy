import { ClipboardList, BookOpen, FileText, GraduationCap } from "lucide-react";

export const STUDENT_ASSESSMENT_TYPES = {
  assignment: {
    label: "Assignment",
    plural: "Assignments",
    path: "/student/assignments",
    icon: ClipboardList,
    color: "bg-indigo-50 text-indigo-600",
  },

  homework: {
    label: "Homework",
    plural: "Homework",
    path: "/student/homework",
    icon: BookOpen,
    color: "bg-orange-50 text-orange-600",
  },

  test: {
    label: "Test",
    plural: "Tests",
    path: "/student/tests",
    icon: FileText,
    color: "bg-cyan-50 text-cyan-600",
  },

  exam: {
    label: "Examination",
    plural: "Examinations",
    path: "/student/exams",
    icon: GraduationCap,
    color: "bg-purple-50 text-purple-600",
  },
};

export const STUDENT_AVAILABILITY = {
  available: {
    label: "Available",
    color: "bg-emerald-50 text-emerald-700",
  },

  upcoming: {
    label: "Upcoming",
    color: "bg-blue-50 text-blue-700",
  },

  expired: {
    label: "Expired",
    color: "bg-red-50 text-red-700",
  },

  closed: {
    label: "Closed",
    color: "bg-slate-100 text-slate-600",
  },
};

export function formatAssessmentDate(value) {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
