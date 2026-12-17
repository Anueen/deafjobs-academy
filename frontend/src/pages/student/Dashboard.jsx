import { GraduationCap, LogOut } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";

const Dashboard = () => {
  const { profile, logout } = useAuth();

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <GraduationCap className="text-indigo-600" size={32} />
          <h1 className="text-xl font-bold">
            Student Dashboard
          </h1>
        </div>

        <button
          onClick={logout}
          className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-red-600"
        >
          <LogOut size={18} />
          Logout
        </button>
      </header>

      <section className="mt-8 rounded-2xl bg-indigo-600 p-6 text-white">
        <h2 className="text-2xl font-bold">
          Welcome, {profile?.name}!
        </h2>

        <p className="mt-2 text-indigo-100">
          Ready to complete your assessments?
        </p>
      </section>
    </main>
  );
};

export default Dashboard;
