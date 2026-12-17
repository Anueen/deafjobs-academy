import { ShieldAlert } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";

const Unauthorized = () => {
  const { logout } = useAuth();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
      <ShieldAlert size={64} className="text-red-500" />

      <h1 className="text-3xl font-bold">Access Denied</h1>

      <p className="text-slate-500">You do not have permission to access this page.</p>

      <button onClick={logout} className="rounded-xl bg-indigo-600 px-6 py-3 text-white">
        Sign out
      </button>
    </main>
  );
};

export default Unauthorized;
