import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BookMarked,
  ClipboardList,
  History,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { Logo } from "../components/layout/Logo.jsx";
import { UserAvatar } from "../components/layout/UserAvatar.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { cn } from "../lib/cn.js";

const navItems = [
  { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/student/catalog", label: "Catalog", icon: Library },
  { to: "/student/requests", label: "Requests", icon: ClipboardList },
  { to: "/student/borrowed", label: "Borrowed", icon: BookMarked },
  { to: "/student/history", label: "History", icon: History },
];

function NavItems({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-1">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition",
              isActive
                ? "bg-neutral-100 text-neutral-900"
                : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900",
            )
          }
        >
          <item.icon className="h-4 w-4" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Logo to="/student/dashboard" />

            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      "rounded-md px-2.5 py-1.5 text-[13px] font-medium transition",
                      isActive
                        ? "bg-neutral-100 text-neutral-900"
                        : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2.5 sm:flex">
              <UserAvatar user={user} size="sm" />
              <span className="hidden text-[13px] font-medium text-neutral-700 lg:inline">
                {user?.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="rounded-md border border-neutral-200 p-1.5 text-neutral-600 transition hover:bg-neutral-50 md:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-neutral-950/30"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          />
          <div className="absolute right-0 top-0 h-full w-[82%] max-w-xs border-l border-neutral-200 bg-white p-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <Logo to="/student/dashboard" />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">
              <NavItems onNavigate={() => setMenuOpen(false)} />
            </div>
            <div className="mt-6 border-t border-neutral-100 pt-4">
              <div className="flex items-center gap-2.5 px-1">
                <UserAvatar user={user} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-neutral-900">
                    {user?.name}
                  </p>
                  <p className="truncate text-[11px] text-neutral-500">{user?.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Log out
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
