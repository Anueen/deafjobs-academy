import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Menu, X, LogOut } from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import { adminNavigation } from "../constants/adminNavigation";

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { profile, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-64
        flex-col bg-slate-900 text-white transition-transform
        duration-300 lg:visible lg:translate-x-0
        motion-reduce:transition-none
        ${sidebarOpen ? "visible translate-x-0" : "invisible -translate-x-full"}`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 border-b border-white/10 p-5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white p-1.5">
            <img src="/logo.webp" alt="DeafJobs Academy" className="size-full object-contain" />
          </div>
          <div>
            <h1 className="font-bold">DeafJobs Academy</h1>
            <p className="text-xs text-slate-400">Teacher Portal</p>
          </div>

          <button
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav aria-label="Teacher navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
          <p className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          {adminNavigation.map(({ name, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3
                text-sm font-medium transition-colors
                ${isActive ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-white/10"}`
              }
            >
              <Icon size={19} aria-hidden="true" />
              {name}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="border-t border-white/10 p-4">
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl
            px-4 py-3 text-sm font-medium text-red-400
            hover:bg-red-500/10"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-h-screen lg:ml-64">
        {/* Header */}
        <header
          className="sticky top-0 z-30 flex h-18 items-center
          justify-between border-b border-slate-200 bg-white px-4 sm:px-6"
        >
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              aria-expanded={sidebarOpen}
              aria-controls="admin-sidebar"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={24} />
            </button>
            <div className="flex min-w-0 items-center gap-2">
              <img
                src="/logo.webp"
                alt="DeafJobs Academy"
                className="size-10 shrink-0 object-contain lg:hidden"
              />

              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-slate-900 lg:text-base">
                  <span className="lg:hidden">DeafJobs Academy</span>
                  <span className="hidden lg:inline">Teacher Portal</span>
                </h2>

                <p className="text-xs text-slate-500 lg:hidden">Teacher Portal</p>
              </div>
            </div>{" "}
          </div>

          {/* Teacher Profile */}
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">{profile?.name}</p>
              <p className="text-xs text-slate-500">Teacher</p>
            </div>

            <div
              className="flex h-10 w-10 items-center justify-center
              rounded-full bg-indigo-100 font-bold text-indigo-700"
            >
              {profile?.name?.charAt(0).toUpperCase() || "T"}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
