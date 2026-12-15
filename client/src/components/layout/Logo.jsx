import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";

export function Logo({ compact = false, to = "/" }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 text-neutral-900">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-neutral-900 text-white">
        <BookOpen className="h-3.5 w-3.5" />
      </span>
      {!compact ? (
        <span className="text-[13px] font-semibold leading-tight tracking-tight">
          Pokhara University Library
        </span>
      ) : null}
    </Link>
  );
}
