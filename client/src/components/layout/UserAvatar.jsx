import { cn } from "../../lib/cn.js";
import { getInitials } from "../../lib/format.js";

export function UserAvatar({ user, size = "md", className }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-100 font-medium text-neutral-700",
        size === "sm" ? "h-7 w-7 text-[11px]" : "h-8 w-8 text-xs",
        className,
      )}
      aria-hidden="true"
    >
      {getInitials(user?.name)}
    </span>
  );
}
