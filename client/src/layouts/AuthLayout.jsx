import { Outlet } from "react-router-dom";
import { Logo } from "../components/layout/Logo.jsx";

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo to="/login" />
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-6 sm:p-7">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
