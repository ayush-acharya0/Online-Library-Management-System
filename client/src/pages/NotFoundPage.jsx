import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../hooks/useAuth.js";
import { ROLE_HOME } from "../lib/constants.js";
import { buttonClasses } from "../lib/button-styles.js";

export function NotFoundPage() {
  const { user } = useAuth();
  const home = user ? ROLE_HOME[user.role] : "/login";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-6 text-center">
      <p className="font-mono text-xs text-neutral-400">404</p>
      <h1 className="mt-2 text-xl font-semibold text-neutral-900">Page not found</h1>
      <p className="mt-1.5 max-w-sm text-sm text-neutral-500">
        The page you requested does not exist.
      </p>
      <Link to={home} className={buttonClasses({ variant: "outline", className: "mt-6" })}>
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </Link>
    </div>
  );
}
