import { cn } from "../../lib/cn.js";

const tones = {
  emerald: "border-emerald-200/80 bg-emerald-50 text-emerald-800",
  amber: "border-amber-200/80 bg-amber-50 text-amber-800",
  blue: "border-sky-200/80 bg-sky-50 text-sky-800",
  rose: "border-rose-200/80 bg-rose-50 text-rose-800",
  neutral: "border-neutral-200 bg-neutral-100 text-neutral-700",
  slate: "border-neutral-200 bg-neutral-100 text-neutral-700",
};

const dotColors = {
  emerald: "bg-emerald-600",
  amber: "bg-amber-600",
  blue: "bg-sky-600",
  rose: "bg-rose-600",
  neutral: "bg-neutral-500",
  slate: "bg-neutral-500",
};

export function Badge({ children, tone = "neutral", className, dot = false }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium",
        tones[tone] ?? tones.neutral,
        className,
      )}
    >
      {dot ? (
        <span className={cn("h-1.5 w-1.5 rounded-full", dotColors[tone] ?? dotColors.neutral)} />
      ) : null}
      {children}
    </span>
  );
}
