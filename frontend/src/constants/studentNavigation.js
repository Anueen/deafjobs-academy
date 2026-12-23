import {
  LayoutDashboard,
  ClipboardList,
  BookOpen,
  Award,
  FileText,
  GraduationCap,
  UserRound,
} from "lucide-react";

export const studentNavigation = [
  {
    name: "Dashboard",
    path: "/student/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Assignments",
    path: "/student/assignments",
    icon: ClipboardList,
  },
  {
    name: "Homework",
    path: "/student/homework",
    icon: BookOpen,
  },
  {
    name: "Tests",
    path: "/student/tests",
    icon: FileText,
  },
  {
    name: "Exams",
    path: "/student/exams",
    icon: GraduationCap,
  },
  {
    name: "My Results",
    path: "/student/results",
    icon: Award,
  },
  {
    name: "Profile",
    path: "/student/profile",
    icon: UserRound,
  },
];
