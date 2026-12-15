import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { ROLE_HOME } from "../lib/constants.js";
import { Spinner } from "../components/ui/Spinner.jsx";

export function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center gap-2.5 bg-neutral-50 text-sm text-neutral-500">
      <Spinner className="h-4 w-4" />
      <span>Loading</span>
    </div>
  );
}

export function ProtectedRoute({ allowedRoles }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullScreenLoader />;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_HOME[user.role] ?? "/login"} replace />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <FullScreenLoader />;
  if (user) {
    return <Navigate to={ROLE_HOME[user.role] ?? "/"} replace />;
  }

  return <Outlet />;
}

export function RootRedirect() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <FullScreenLoader />;
  return <Navigate to={user ? ROLE_HOME[user.role] : "/login"} replace />;
}
