import { cn } from "./cn.js";

const variants = {
  primary:
    "bg-neutral-900 text-white hover:bg-neutral-800 active:bg-neutral-950",
  secondary:
    "bg-neutral-100 text-neutral-900 hover:bg-neutral-200 active:bg-neutral-300",
  outline:
    "border border-neutral-300 bg-white text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50 active:bg-neutral-100",
  ghost: "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
  danger: "bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800",
  dangerOutline:
    "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
};

const sizes = {
  sm: "h-8 rounded-md px-2.5 text-xs",
  md: "h-9 rounded-md px-3.5 text-sm",
  lg: "h-10 rounded-md px-4 text-sm",
  icon: "h-8 w-8 rounded-md",
};

export function buttonClasses({ variant = "primary", size = "md", className } = {}) {
  return cn(
    "inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/20 disabled:pointer-events-none disabled:opacity-50",
    variants[variant] ?? variants.primary,
    sizes[size] ?? sizes.md,
    className,
  );
}
