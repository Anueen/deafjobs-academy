import { Users, ClipboardList, Camera, Trophy } from "lucide-react";
import { useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";

import {
  getCurrentUser,
  checkBackendHealth,
  checkTeacherAccess,
  checkDatabaseAccess,
} from "../../services/authService";

const stats = [
  {
    title: "Students",
    value: 0,
    icon: Users,
    color: "bg-indigo-100 text-indigo-600",
  },
  {
    title: "Assignments",
    value: 0,
    icon: ClipboardList,
    color: "bg-blue-100 text-blue-600",
  },
  {
    title: "Homework",
    value: 0,
    icon: Camera,
    color: "bg-emerald-100 text-emerald-600",
  },
  {
    title: "Tests & Exams",
    value: 0,
    icon: Trophy,
    color: "bg-amber-100 text-amber-600",
  },
];

const Dashboard = () => {
  const { user, loading , profile } = useAuth();

  useEffect(() => {
    if (loading || !user) return;

    const testConnection = async () => {
      try {
        const health = await checkBackendHealth();
        console.log("Backend:", health);

        const profile = await getCurrentUser();
        console.log("Authenticated User:", profile);

        const access = await checkTeacherAccess();
        console.log("Teacher Access:", access);

        const database = await checkDatabaseAccess();
        console.log("Database Access:", database);
      } catch (error) {
        console.error("API Error:", error.response?.data || error.message);
      }
    };

    testConnection();
  }, [user, loading]);
  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section
        className="rounded-2xl bg-linear-to-r
        from-indigo-600 to-violet-600 p-6 text-white sm:p-8"
      >
        <p className="text-sm text-indigo-100">Teacher Dashboard</p>

        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Welcome, {profile?.name}!</h1>

        <p className="mt-2 text-indigo-100">Manage your students and assessments.</p>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map(({ title, value, icon: Icon, color }) => (
          <div key={title} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className={`inline-flex rounded-xl p-3 ${color}`}>
              <Icon size={24} />
            </div>

            <h2 className="mt-4 text-3xl font-bold text-slate-900">{value}</h2>

            <p className="mt-1 text-sm text-slate-500">{title}</p>
          </div>
        ))}
      </section>

      {/* Levels */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-bold text-slate-900">Levels & Topics</h2>

        <p className="mt-2 text-sm text-slate-500">
          Organize your English grammar assessments by level and topic.
        </p>

        <div
          className="mt-6 rounded-xl border-2 border-dashed
          border-slate-200 p-8 text-center text-sm text-slate-500"
        >
          Levels will appear here after database configuration.
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
