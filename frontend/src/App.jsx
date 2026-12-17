import { Routes, Route, Navigate } from "react-router-dom";

// Public Pages
import Login from "./pages/public/Login";
import Unauthorized from "./pages/public/Unauthorized";

// Admin Pages
import AdminDashboard from "./pages/admin/Dashboard";
import Students from "./pages/admin/Students";
import Levels from "./pages/admin/Levels";
import QuestionBank from "./pages/admin/QuestionBank";
import Assignments from "./pages/admin/Assignments";
import Homework from "./pages/admin/Homework";
import Tests from "./pages/admin/Tests";
import Exams from "./pages/admin/Exams";
import Submissions from "./pages/admin/Submissions";
import Results from "./pages/admin/Results";
import SecurityLogs from "./pages/admin/SecurityLogs";
import Settings from "./pages/admin/Settings";
import Batches from "./pages/admin/Batches";
// Student Pages
import StudentDashboard from "./pages/student/Dashboard";

// Layouts
import AdminLayout from "./layouts/AdminLayout";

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
          <Route path="levels" element={<Levels />} />
          <Route path="questions" element={<QuestionBank />} />
          <Route path="assignments" element={<Assignments />} />
          <Route path="homework" element={<Homework />} />
          <Route path="tests" element={<Tests />} />
          <Route path="batches" element={<Batches />} />
          <Route path="exams" element={<Exams />} />
          <Route path="submissions" element={<Submissions />} />
          <Route path="results" element={<Results />} />
          <Route path="security" element={<SecurityLogs />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>

      {/* Student Routes */}
      <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route path="/student/dashboard" element={<StudentDashboard />} />
      </Route>

      {/* Unauthorized Route */}
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Fallback Route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
