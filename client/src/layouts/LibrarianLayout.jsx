import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  AlarmClock,
  BookCheck,
  ClipboardList,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import { Logo } from "../components/layout/Logo.jsx";
import { UserAvatar } from "../components/layout/UserAvatar.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { cn } from "../lib/cn.js";

const navItems = [
  { to: "/librarian/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/librarian/books", label: "Inventory", icon: Library },
  { to: "/librarian/requests", label: "Requests", icon: ClipboardList },
  { to: "/librarian/loans", label: "Loans", icon: BookCheck },
  { to: "/librarian/overdue", label: "Overdue", icon: AlarmClock },
  { to: "/librarian/students", label: "Students", icon: Users },
];

function LibrarianNav({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-0.5">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition",
              isActive
                ? "bg-neutral-100 text-neutral-900"
                : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900",
            )
          }
        >
          {({ isActive }) => (
            <>
              <item.icon
                className={cn(
                  "h-4 w-4",
                  isActive ? "text-neutral-900" : "text-neutral-400",
                )}
              />
              {item.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function SidebarContent({ user, onLogout, onNavigate }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center border-b border-neutral-100 px-4">
        <Logo to="/librarian/dashboard" />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2.5 text-[11px] font-medium uppercase tracking-wider text-neutral-400">
          Librarian
        </p>
        <LibrarianNav onNavigate={onNavigate} />
      </div>
      <div className="border-t border-neutral-100 p-3">
        <div className="flex items-center gap-2.5 px-1">
          <UserAvatar user={user} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-neutral-900">{user?.name}</p>
            <p className="truncate text-[11px] text-neutral-500">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-2.5 flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
        >
          <LogOut className="h-3.5 w-3.5" />
          Log out
        </button>
      </div>
    </div>
  );
}

export function LibrarianLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-56 border-r border-neutral-200 bg-white lg:block">
        <SidebarContent user={user} onLogout={handleLogout} />
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-neutral-200 bg-white px-4 lg:hidden">
        <Logo to="/librarian/dashboard" />
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="rounded-md border border-neutral-200 p-1.5 text-neutral-600 transition hover:bg-neutral-50"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-neutral-950/30"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          />
          <div className="absolute left-0 top-0 h-full w-[82%] max-w-xs border-r border-neutral-200 bg-white">
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="absolute right-3 top-3.5 z-10 rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent
              user={user}
              onLogout={handleLogout}
              onNavigate={() => setMenuOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <div className="lg:pl-56">
        <main className="mx-auto max-w-6xl px-4 py-7 sm:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
