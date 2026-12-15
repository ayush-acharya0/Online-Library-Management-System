import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "../../lib/cn.js";

const variants = {
  error: {
    Icon: AlertCircle,
    wrapper: "border-rose-200 bg-rose-50/70 text-rose-900",
    iconColor: "text-rose-600",
  },
  warning: {
    Icon: AlertTriangle,
    wrapper: "border-amber-200 bg-amber-50/70 text-amber-900",
    iconColor: "text-amber-600",
  },
  success: {
    Icon: CheckCircle2,
    wrapper: "border-emerald-200 bg-emerald-50/70 text-emerald-900",
    iconColor: "text-emerald-600",
  },
  info: {
    Icon: Info,
    wrapper: "border-neutral-200 bg-neutral-100/70 text-neutral-800",
    iconColor: "text-neutral-600",
  },
};

export function Alert({ variant = "info", title, children, className }) {
  const style = variants[variant] ?? variants.info;
  const Icon = style.Icon;

  return (
    <div className={cn("flex gap-2.5 rounded-lg border px-3.5 py-3", style.wrapper, className)}>
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", style.iconColor)} />
      <div className="min-w-0 text-[13px] leading-5">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={title ? "mt-0.5 opacity-90" : ""}>{children}</div> : null}
      </div>
    </div>
  );
}
