import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const PublicRoute = () => {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p role="status">Loading...</p>
      </div>
    );
  }

  if (user) {
    if (role === "teacher") {
      return <Navigate to="/admin/dashboard" replace />;
    }

    if (role === "student") {
      return <Navigate to="/student/dashboard" replace />;
    }

    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};

export default PublicRoute;
