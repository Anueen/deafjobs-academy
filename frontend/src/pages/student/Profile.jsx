import { useRef, useState } from "react";

import {
  UserRound,
  Mail,
  ShieldCheck,
  GraduationCap,
  Contact,
  CheckCircle2,
  CircleAlert,
  LogOut,
  LoaderCircle,
  Info,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";

import { auth } from "../../services/firebase";
import { useAuth } from "../../hooks/useAuth";

const LEVEL_NAMES = {
  "level-1": "Level 1 — Basic English Grammar",
  "level-2": "Level 2 — Intermediate English Grammar",
  "level-3": "Level 3 — Professional & Practical English",
};

function ProfileField({ label, value, icon: Icon, style }) {
  return (
    <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4">
      <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${style}`}>
        <Icon size={23} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-500">{label}</p>

        <p className="mt-1 break-words text-sm font-bold text-slate-800">
          {value || "Not available"}
        </p>
      </div>
    </div>
  );
}

export default function Profile() {
  const { profile } = useAuth();

  const navigate = useNavigate();

  const logoutRef = useRef(false);

  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const name = profile?.name?.trim() || "Student";

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  const active = profile?.active === true;

  const levelName = LEVEL_NAMES[profile?.levelId] || profile?.levelId || "Not available";

  const fields = [
    {
      label: "Full Name",
      value: profile?.name,
      icon: UserRound,
      style: "bg-indigo-100 text-indigo-600",
    },
    {
      label: "Email Address",
      value: profile?.email,
      icon: Mail,
      style: "bg-blue-100 text-blue-600",
    },
    {
      label: "Student ID",
      value: profile?.studentId,
      icon: Contact,
      style: "bg-orange-100 text-orange-600",
    },
    {
      label: "Learning Level",
      value: levelName,
      icon: GraduationCap,
      style: "bg-purple-100 text-purple-600",
    },
  ];

  const handleLogout = async () => {
    if (logoutRef.current) return;

    logoutRef.current = true;
    setLoggingOut(true);
    setError("");

    try {
      await signOut(auth);

      navigate("/login", {
        replace: true,
      });
    } catch {
      setError("Unable to log out. Please try again.");
    } finally {
      logoutRef.current = false;
      setLoggingOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* PAGE TITLE */}

      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">My Profile</h1>

        <p className="mt-1 text-sm text-slate-500">View your student account information.</p>
      </div>

      {/* PROFILE HERO */}

      <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-indigo-600 via-indigo-700 to-violet-700 px-5 py-6 text-center text-white sm:px-8">
        {/* BACKGROUND DECORATIONS */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 size-56 rounded-full bg-white/10"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-12 size-64 rounded-full bg-white/10"
        />

        <GraduationCap
          aria-hidden="true"
          size={130}
          strokeWidth={1}
          className="pointer-events-none absolute right-8 bottom-4 hidden rotate-12 text-white/10 sm:block"
        />

        {/* PROFILE AVATAR */}

        <div className="relative lg:flex lg:items-center lg:gap-6 lg:text-left">
          <div className="mx-auto flex size-24 shrink-0 items-center justify-center rounded-full bg-white/20 lg:mx-0">
            <div className="flex size-23 items-center justify-center rounded-full bg-white text-3xl font-extrabold text-indigo-700 shadow-lg sm:size-26 sm:text-4xl">
              {initials || "S"}
            </div>
          </div>

          <h2 className="mt-5 break-words text-2xl font-extrabold sm:text-3xl">{name}</h2>

          <p className="mt-2 text-sm text-indigo-100">DeafJobs Academy Student</p>

          {/* ACCOUNT STATUS */}

          <div
            className={`mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ${
              active ? "bg-white text-emerald-700" : "bg-amber-100 text-amber-800"
            }`}
          >
            {active ? <CheckCircle2 size={17} /> : <CircleAlert size={17} />}

            {active ? "Active Student" : profile ? "Inactive Account" : "Status unavailable"}
          </div>
        </div>
      </section>

      {/* PERSONAL INFORMATION */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
            <Contact size={23} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">Personal Information</h2>

            <p className="mt-1 text-xs text-slate-500">Your registered student details.</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map((field) => (
            <ProfileField key={field.label} {...field} />
          ))}
        </div>
      </section>

      {/* ACCOUNT AND SECURITY */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
            <ShieldCheck size={26} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">Account & Security</h2>

            <p className="mt-1 text-xs text-slate-500">Keep your account safe.</p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-2xl bg-blue-50 p-4">
          <Info size={23} className="shrink-0 text-blue-600" />

          <div>
            <h3 className="text-sm font-bold text-blue-800">Need to update your account?</h3>

            <p className="mt-2 text-sm leading-relaxed text-blue-700">
              Contact your teacher if you need to change your name, email address or password.
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-3 rounded-2xl bg-slate-50 p-4">
          <ShieldCheck size={22} className="shrink-0 text-slate-500" />

          <p className="text-sm leading-relaxed text-slate-600">
            Never share your password with other students.
          </p>
        </div>
      </section>

      {/* LOGOUT */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <LogOut size={24} />
          </div>

          <div>
            <h2 className="font-bold text-slate-900">Logout</h2>

            <p className="mt-1 text-sm text-slate-500">Sign out of your student account.</p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            <CircleAlert size={19} className="shrink-0" />

            {error}
          </div>
        )}

        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className="mt-5 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl border-2 border-red-200 bg-red-50 px-4 py-3 font-bold text-red-600 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loggingOut ? <LoaderCircle size={21} className="animate-spin" /> : <LogOut size={21} />}

          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </section>

      {/* FOOTER */}

      <div className="py-3 text-center">
        <div className="flex items-center justify-center gap-2 text-slate-400">
          <GraduationCap size={19} />

          <p className="text-xs font-semibold">DeafJobs Academy</p>
        </div>

        <p className="mt-1 text-xs text-slate-400">Student Portal</p>
      </div>
    </div>
  );
}
