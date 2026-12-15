import { BookOpen } from "lucide-react";
import { cn } from "../../lib/cn.js";

export function EmptyState({
  icon: Icon = BookOpen,
  title,
  description,
  action,
  className,
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-neutral-300 bg-white px-6 py-12 text-center",
        className,
      )}
    >
      <Icon className="mb-3 h-5 w-5 text-neutral-400" />
      <h3 className="text-sm font-semibold text-neutral-900">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-[13px] leading-5 text-neutral-500">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
