import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../lib/cn.js";

export function Pagination({ meta, onChange, className }) {
  if (!meta || meta.total === 0) return null;

  const start = (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-neutral-100 px-4 py-3 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <p className="tabular-nums">
        Showing <span className="font-medium text-neutral-800">{start}</span>–
        <span className="font-medium text-neutral-800">{end}</span> of{" "}
        <span className="font-medium text-neutral-800">{meta.total}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange(meta.page - 1)}
          disabled={meta.page <= 1}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>
        <span className="min-w-16 text-center text-xs font-medium text-neutral-500 tabular-nums">
          {meta.page} / {meta.totalPages}
        </span>
        <button
          type="button"
          onClick={() => onChange(meta.page + 1)}
          disabled={meta.page >= meta.totalPages}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
