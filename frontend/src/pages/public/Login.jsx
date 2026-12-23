import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ClipboardList,
  Camera,
  BookOpen,
  Trophy,
} from "lucide-react";
import { auth } from "../../services/firebase";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setError(
        err.code === "auth/too-many-requests"
          ? "Too many attempts. Please try again later."
          : "Unable to sign in. Check your email and password.",
      );
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { title: "Assignment", icon: ClipboardList },
    { title: "Homework", icon: Camera },
    { title: "Test", icon: BookOpen },
    { title: "Exam", icon: Trophy },
  ];

  return (
    <main className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
      {/* Left Section */}
      <section className="relative hidden flex-col justify-center overflow-hidden bg-indigo-700 p-16 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-white/10" />

        <div className="relative">
          <div className="inline-flex rounded-3xl bg-white p-4 shadow-lg">
            <img src="/logo.webp" alt="DeafJobs Academy" className="size-24 object-contain" />
          </div>
          <h1 className="mt-8 text-5xl font-bold leading-tight">
            Learn. Practice.
            <br />
            Achieve.
          </h1>

          <p className="mt-5 max-w-md text-lg text-indigo-100">
            Your simple and accessible online assessment portal.
          </p>

          <div className="mt-10 grid max-w-md grid-cols-2 gap-4">
            {features.map(({ title, icon: Icon }) => (
              <div key={title} className="rounded-2xl border border-white/20 bg-white/10 p-5">
                <Icon size={28} />
                <p className="mt-3 font-semibold">{title}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Login Section */}
      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          {/* Branding */}
          <div className="mb-10 flex items-center gap-3">
            <img
              src="/logo.webp"
              alt="DeafJobs Academy"
              className="size-16 shrink-0 object-contain"
            />

            <div>
              <h2 className="text-xl font-bold text-slate-900">DeafJobs Academy</h2>
              <p className="text-xs text-slate-500">Online Assessment Portal</p>
            </div>
          </div>

          <h2 className="text-3xl font-bold text-slate-900">Welcome back!</h2>

          <p className="mt-2 text-slate-500">Sign in to access your account.</p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            {/* Email */}
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white py-4 pl-12 pr-4 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white py-4 pl-12 pr-12 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                />

                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-4 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowRight size={20} />}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-500">
            Don't have an account? Contact your teacher.
          </p>

          <p className="mt-10 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} DeafJobs Academy
          </p>
        </div>
      </section>
    </main>
  );
};

export default Login;
