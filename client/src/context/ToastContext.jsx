import { useCallback, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "../lib/cn.js";
import { ToastContext } from "./toast-context.js";

const toneStyles = {
  success: {
    icon: CheckCircle2,
    iconColor: "text-emerald-600",
  },
  error: {
    icon: AlertCircle,
    iconColor: "text-rose-600",
  },
  info: {
    icon: Info,
    iconColor: "text-neutral-600",
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const push = useCallback(
    (tone, message) => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      setToasts((current) => [...current, { id, tone, message }]);
      const timer = setTimeout(() => dismiss(id), tone === "error" ? 6000 : 4000);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  const toast = useMemo(
    () => ({
      success: (message) => push("success", message),
      error: (message) => push("error", message),
      info: (message) => push("info", message),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6"
        aria-live="polite"
      >
        {toasts.map((item) => {
          const style = toneStyles[item.tone] ?? toneStyles.info;
          const Icon = style.icon;
          return (
            <div
              key={item.id}
              className={cn(
                "pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-3 text-neutral-900 shadow-lg",
                "animate-slide-up",
              )}
            >
              <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", style.iconColor)} />
              <p className="flex-1 text-[13px] font-medium leading-5">{item.message}</p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="rounded p-0.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
