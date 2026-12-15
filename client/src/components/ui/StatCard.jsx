import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { cn } from "../../lib/cn.js";

export function StatCard({ label, value, tone = "neutral", to, className }) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-neutral-500">{label}</p>
        {to ? (
          <ArrowUpRight className="h-3.5 w-3.5 text-neutral-400 transition group-hover:text-neutral-900" />
        ) : null}
      </div>
      <p
        className={cn(
          "mt-2 text-2xl font-semibold tracking-tight tabular-nums",
          tone === "rose" ? "text-rose-600" : "text-neutral-900",
        )}
      >
        {value}
      </p>
    </>
  );

  const classes = cn(
    "group block bg-white px-4 py-3.5 transition",
    to && "hover:bg-neutral-50/80",
    className,
  );

  return to ? (
    <Link to={to} className={classes}>
      {content}
    </Link>
  ) : (
    <div className={classes}>{content}</div>
  );
}
