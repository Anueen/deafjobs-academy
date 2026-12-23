import { Routes, Route, Navigate } from "react-router-dom";

// Public Pages
import Login from "./pages/public/Login";
import Unauthorized from "./pages/public/Unauthorized";

// Admin Pages
import AdminDashboard from "./pages/admin/Dashboard";
import Students from "./pages/admin/Students";
import Batches from "./pages/admin/Batches";
import Levels from "./pages/admin/Levels";
import QuestionBank from "./pages/admin/QuestionBank";
import Assignments from "./pages/admin/Assignments";
import Homework from "./pages/admin/Homework";
import Tests from "./pages/admin/Tests";
import Exams from "./pages/admin/Exams";
import Submissions from "./pages/admin/Submissions";
import AdminResults from "./pages/admin/Results";
import SecurityLogs from "./pages/admin/SecurityLogs";
import Settings from "./pages/admin/Settings";

// Student Pages
import StudentDashboard from "./pages/student/Dashboard";
import StudentAssessmentList from "./pages/student/StudentAssessmentList";
import StudentAssessmentDetails from "./pages/student/AssessmentDetails";
import StudentAssessmentAttempt from "./pages/student/AssessmentAttempt";
import StudentResults from "./pages/student/Results";
import StudentProfile from "./pages/student/Profile";

// Layouts
import AdminLayout from "./layouts/AdminLayout";
import StudentLayout from "./layouts/StudentLayout";

// Route Guards
import ProtectedRoute from "./routes/ProtectedRoute";
import PublicRoute from "./routes/PublicRoute";

const App = () => {
  return (
    <Routes>
      {/* Default Route */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Public Routes */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>

      {/* Teacher Routes */}
      <Route element={<ProtectedRoute allowedRoles={["teacher"]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />

          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="students" element={<Students />} />
          <Route path="batches" element={<Batches />} />
          <Route path="levels" element={<Levels />} />
          <Route path="questions" element={<QuestionBank />} />
          <Route path="assignments" element={<Assignments />} />
          <Route path="homework" element={<Homework />} />
          <Route path="tests" element={<Tests />} />
          <Route path="exams" element={<Exams />} />
          <Route path="submissions" element={<Submissions />} />
          <Route path="results" element={<AdminResults />} />
          <Route path="security" element={<SecurityLogs />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>

      {/* Student Routes */}
      <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />

          <Route path="dashboard" element={<StudentDashboard />} />

          <Route
            path="assignments"
            element={<StudentAssessmentList key="assignment" type="assignment" />}
          />

          <Route
            path="homework"
            element={<StudentAssessmentList key="homework" type="homework" />}
          />

          <Route path="tests" element={<StudentAssessmentList key="test" type="test" />} />
          <Route path="exams" element={<StudentAssessmentList key="exam" type="exam" />} />
          <Route path="assessments/:id" element={<StudentAssessmentDetails />} />
          <Route path="attempts/:id" element={<StudentAssessmentAttempt />} />
          <Route path="results" element={<StudentResults />} />
          <Route path="profile" element={<StudentProfile />} />

        </Route>
      </Route>

      {/* Unauthorized Route */}
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Fallback Route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
