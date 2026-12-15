import { cn } from "../../lib/cn.js";

export function Card({ children, className, as: Component = "div", ...props }) {
  return (
    <Component
      className={cn(
        "rounded-lg border border-neutral-200 bg-white",
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}

export function CardHeader({ title, description, action, className }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-4 py-3.5 sm:px-5",
        className,
      )}
    >
      <div>
        <h2 className="text-sm font-semibold text-neutral-900">{title}</h2>
        {description ? (
          <p className="mt-0.5 text-xs text-neutral-500">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
