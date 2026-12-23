import { useEffect, useState } from "react";

import { NavLink, Link, Outlet, useNavigate, useLocation } from "react-router-dom";

import {
  House,
  LayoutGrid,
  Award,
  UserRound,
  LogOut,
  X,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";

import { signOut } from "firebase/auth";

import { auth } from "../services/firebase";

import { useAuth } from "../hooks/useAuth";

import { studentNavigation } from "../constants/studentNavigation";

const NAV_STYLES = {
  "/student/dashboard": "bg-indigo-100 text-indigo-600",
  "/student/assignments": "bg-indigo-100 text-indigo-600",
  "/student/homework": "bg-orange-100 text-orange-600",
  "/student/tests": "bg-cyan-100 text-cyan-700",
  "/student/exams": "bg-purple-100 text-purple-600",
  "/student/results": "bg-amber-100 text-amber-700",
  "/student/profile": "bg-slate-100 text-slate-600",
};

const TASK_PATHS = [
  "/student/assignments",
  "/student/homework",
  "/student/tests",
  "/student/exams",
  "/student/assessments",
];

function Brand() {
  return (
    <Link to="/student/dashboard" className="flex min-w-0 items-center gap-3">
      <img src="/logo.webp" alt="DeafJobs Academy" className="size-12 shrink-0 object-contain" />

      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-slate-900">DeafJobs Academy</p>

        <p className="text-xs text-slate-500">Student Portal</p>
      </div>
    </Link>
  );
}

function LogoutButton({ loggingOut, onLogout }) {
  return (
    <button
      type="button"
      disabled={loggingOut}
      onClick={onLogout}
      className="flex min-h-12 w-full items-center
        justify-center gap-3 rounded-xl bg-red-50
        px-4 py-3 text-sm font-semibold text-red-600
        transition hover:bg-red-100 disabled:opacity-50"
    >
      {loggingOut ? <LoaderCircle size={19} className="animate-spin" /> : <LogOut size={19} />}

      {loggingOut ? "Logging out..." : "Logout"}
    </button>
  );
}

export default function StudentLayout() {
  const { profile } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [tasksOpen, setTasksOpen] = useState(false);

  const [loggingOut, setLoggingOut] = useState(false);

  const [error, setError] = useState("");

  const pathname = location.pathname;

  const initial = profile?.name?.trim().charAt(0).toUpperCase() || "S";

  const isTaskPage = TASK_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  // Hide portal navigation during an active assessment.
  const isAttemptPage = pathname.startsWith("/student/attempts/");

  const isHomeworkSubmissionPage = /^\/student\/assessments\/[^/]+\/homework\/?$/.test(pathname);

  const isFocusedPage = isAttemptPage || isHomeworkSubmissionPage;

  const currentItem = studentNavigation.find(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
  );

  const pageTitle =
    pathname === "/student/dashboard"
      ? "Home"
      : currentItem?.name || (isTaskPage ? "My Tasks" : "Student Portal");

  const taskNavigation = studentNavigation.filter((item) =>
    ["/student/assignments", "/student/homework", "/student/tests", "/student/exams"].includes(
      item.path,
    ),
  );

  useEffect(() => {
    setTasksOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!tasksOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setTasksOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;

      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [tasksOpen]);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    try {
      await signOut(auth);

      navigate("/login", {
        replace: true,
      });
    } catch {
      setError("Unable to log out. Try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  if (isFocusedPage) {
    return (
      <div className="min-h-dvh bg-slate-50">
        <main className="mx-auto max-w-7xl p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-slate-50">
      {/* DESKTOP SIDEBAR */}

      <aside
        className="fixed inset-y-0 left-0 z-40 hidden
          w-64 flex-col border-r border-slate-200
          bg-white lg:flex"
      >
        <div className="border-b border-slate-100 p-5">
          <Brand />
        </div>

        <nav aria-label="Student navigation" className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          <p
            className="mb-3 px-3 text-[11px]
              font-bold tracking-widest text-slate-400"
          >
            LEARNING
          </p>

          <div className="space-y-1">
            {studentNavigation.map((item) => {
              const Icon = item.icon;

              const name = item.path === "/student/dashboard" ? "Home" : item.name;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `group flex min-h-12 items-center
                      gap-3 rounded-xl px-3 py-1.5
                      text-sm font-semibold transition
                      ${
                        isActive
                          ? "bg-indigo-50 text-indigo-700"
                          : "text-slate-600 hover:bg-slate-50"
                      }`
                  }
                >
                  <span
                    className={`flex size-9 shrink-0
                      items-center justify-center rounded-xl
                      ${NAV_STYLES[item.path] || "bg-slate-100 text-slate-600"}`}
                  >
                    <Icon size={19} />
                  </span>

                  <span className="flex-1">{name}</span>

                  <ChevronRight
                    size={15}
                    className="text-slate-300
                      group-hover:text-indigo-500"
                  />
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* DESKTOP PROFILE */}

        <div className="border-t border-slate-100 p-4">
          <Link
            to="/student/profile"
            className="mb-4 flex items-center
              gap-3 rounded-xl p-2 hover:bg-slate-50"
          >
            <div
              className="flex size-11 shrink-0
                items-center justify-center rounded-full
                bg-indigo-100 font-bold text-indigo-700"
            >
              {initial}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-800">
                {profile?.name || "Student"}
              </p>

              <p className="text-xs text-slate-500">Student</p>
            </div>
          </Link>

          {error && (
            <p role="alert" className="mb-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <LogoutButton loggingOut={loggingOut} onLogout={handleLogout} />
        </div>
      </aside>

      {/* MAIN AREA */}

      <div className="lg:ml-64">
        {/* HEADER */}

        <header
          className="sticky top-0 z-30 flex h-18
            items-center justify-between gap-3
            border-b border-slate-200 bg-white
            px-4 sm:px-6"
        >
          <div className="min-w-0 lg:hidden">
            <Brand />
          </div>

          <div className="hidden lg:block">
            <h2 className="text-lg font-bold text-slate-900">{pageTitle}</h2>

            <p className="text-xs text-slate-500">Learn at your own pace</p>
          </div>

          <Link
            to="/student/profile"
            aria-label="My profile"
            className="flex shrink-0 items-center gap-3"
          >
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">{profile?.name || "Student"}</p>

              <p className="text-xs text-slate-500">Student</p>
            </div>

            <div
              className="flex size-11 items-center
                justify-center rounded-full bg-indigo-100
                font-bold text-indigo-700"
            >
              {initial}
            </div>
          </Link>
        </header>

        {/* PAGE CONTENT */}

        <main
          className="mx-auto max-w-7xl px-4 pt-5
            pb-[calc(6rem+env(safe-area-inset-bottom))]
            sm:px-6 sm:pt-6 lg:pb-6"
        >
          <Outlet />

          {pathname === "/student/profile" && (
            <div className="mt-6 lg:hidden">
              {error && (
                <p role="alert" className="mb-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <LogoutButton loggingOut={loggingOut} onLogout={handleLogout} />
            </div>
          )}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION */}

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40
          border-t border-slate-200 bg-white
          px-2 pt-2
          pb-[max(0.5rem,env(safe-area-inset-bottom))]
          shadow-[0_-4px_20px_rgba(15,23,42,0.04)]
          lg:hidden"
      >
        <div className="grid grid-cols-4 gap-1">
          <NavLink
            to="/student/dashboard"
            className={({ isActive }) =>
              `flex min-h-14 flex-col items-center
                justify-center gap-1 rounded-xl
                text-xs font-semibold transition
                ${isActive ? "bg-indigo-50 text-indigo-600" : "text-slate-500"}`
            }
          >
            <House size={23} />
            Home
          </NavLink>

          <button
            type="button"
            aria-expanded={tasksOpen}
            aria-controls="mobile-task-menu"
            onClick={() => setTasksOpen(true)}
            className={`flex min-h-14 flex-col
              items-center justify-center gap-1
              rounded-xl text-xs font-semibold
              ${isTaskPage || tasksOpen ? "bg-indigo-50 text-indigo-600" : "text-slate-500"}`}
          >
            <LayoutGrid size={23} />
            Tasks
          </button>

          <NavLink
            to="/student/results"
            className={({ isActive }) =>
              `flex min-h-14 flex-col items-center
                justify-center gap-1 rounded-xl
                text-xs font-semibold
                ${isActive ? "bg-indigo-50 text-indigo-600" : "text-slate-500"}`
            }
          >
            <Award size={23} />
            Results
          </NavLink>

          <NavLink
            to="/student/profile"
            className={({ isActive }) =>
              `flex min-h-14 flex-col items-center
                justify-center gap-1 rounded-xl
                text-xs font-semibold
                ${isActive ? "bg-indigo-50 text-indigo-600" : "text-slate-500"}`
            }
          >
            <UserRound size={23} />
            Profile
          </NavLink>
        </div>
      </nav>

      {/* MOBILE TASK MENU */}

      {tasksOpen && (
        <div
          className="fixed inset-0 z-50 flex
            items-end lg:hidden"
        >
          <button
            type="button"
            aria-label="Close tasks menu"
            onClick={() => setTasksOpen(false)}
            className="absolute inset-0 bg-slate-900/40"
          />

          <section
            id="mobile-task-menu"
            aria-label="Choose an activity"
            className="relative max-h-[85dvh] w-full
              overflow-y-auto rounded-t-3xl bg-white
              px-5 pt-3
              pb-[max(1.5rem,env(safe-area-inset-bottom))]
              shadow-2xl"
          >
            <div
              aria-hidden="true"
              className="mx-auto mb-5 h-1.5 w-10
                rounded-full bg-slate-200"
            />

            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">My Tasks</h2>

                <p className="mt-1 text-sm text-slate-500">Choose an activity.</p>
              </div>

              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setTasksOpen(false)}
                className="flex size-11 items-center
                  justify-center rounded-xl bg-slate-100
                  text-slate-600"
              >
                <X size={22} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {taskNavigation.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setTasksOpen(false)}
                    className={`flex min-h-32 flex-col
                      justify-between rounded-2xl p-4
                      transition active:scale-[0.98]
                      ${NAV_STYLES[item.path]}`}
                  >
                    <Icon size={32} strokeWidth={1.8} />

                    <div className="mt-4 flex items-center justify-between gap-1">
                      <span className="text-sm font-bold">{item.name}</span>

                      <ChevronRight size={17} />
                    </div>
                  </NavLink>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
