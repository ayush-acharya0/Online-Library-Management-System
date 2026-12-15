import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { cn } from "../../lib/cn.js";

export function BookCard({ book }) {
  const isAvailable = book.availableCopies > 0;

  return (
    <Link
      to={`/student/books/${book.id}`}
      className="group flex flex-col justify-between rounded-lg border border-neutral-200 bg-white p-4 transition hover:border-neutral-400"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-neutral-500">
            {book.category}
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-neutral-300 transition group-hover:text-neutral-700" />
        </div>
        <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-neutral-900">
          {book.title}
        </h3>
        <p className="mt-0.5 truncate text-xs text-neutral-500">{book.author}</p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3 text-xs">
        <span className="font-mono text-[11px] text-neutral-400">{book.isbn}</span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-medium tabular-nums",
            isAvailable ? "text-emerald-700" : "text-neutral-500",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isAvailable ? "bg-emerald-600" : "bg-rose-500",
            )}
          />
          {book.availableCopies}/{book.quantity} available
        </span>
      </div>
    </Link>
  );
}
