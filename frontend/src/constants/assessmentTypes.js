import {
  ClipboardList,
  Camera,
  FileText,
  GraduationCap,
} from "lucide-react";

export const ASSESSMENT_TYPES = [
  {
    value: "assignment",
    label: "Assignment",
    icon: ClipboardList,
    color: "bg-indigo-100 text-indigo-600",
  },
  {
    value: "homework",
    label: "Homework",
    icon: Camera,
    color: "bg-green-100 text-green-600",
  },
  {
    value: "test",
    label: "Test",
    icon: FileText,
    color: "bg-orange-100 text-orange-600",
  },
  {
    value: "exam",
    label: "Examination",
    icon: GraduationCap,
    color: "bg-purple-100 text-purple-600",
  },
];

export const ASSESSMENT_STATUSES = [
  {
    value: "draft",
    label: "Draft",
    color: "bg-slate-100 text-slate-600",
  },
  {
    value: "published",
    label: "Published",
    color: "bg-green-100 text-green-600",
  },
  {
    value: "closed",
    label: "Closed",
    color: "bg-amber-100 text-amber-600",
  },
  {
    value: "archived",
    label: "Archived",
    color: "bg-gray-100 text-gray-600",
  },
];

export const AUDIENCE_TYPES = [
  {
    value: "all",
    label: "All Students",
  },
  {
    value: "batches",
    label: "Selected Batches",
  },
  {
    value: "students",
    label: "Selected Students",
  },
];

export const QUESTION_MODES = [
  {
    value: "fixed",
    label: "Fixed Questions",
    description: "Students receive the same questions.",
  },
  {
    value: "random",
    label: "Random Questions",
    description: "Questions are selected individually.",
  },
];
