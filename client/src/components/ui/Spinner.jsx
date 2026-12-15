import { Loader2 } from "lucide-react";
import { cn } from "../../lib/cn.js";

export function Spinner({ className }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin text-neutral-500", className)} />;
}

export function PageLoader({ label = "Loading" }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-2.5 text-sm text-neutral-500">
      <Spinner className="h-4 w-4" />
      <span>{label}</span>
    </div>
  );
}
