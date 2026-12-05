import type { ReactNode } from "react";
import { StatusIcon } from "@/components/ui";

/**
 * Short form feedback under a form. Status colors are never text on the light background,
 * so the text stays ink and the status is carried by a small filled icon.
 */
export function FormMessage({ tone, children, className = "" }: { tone: "error" | "success" | "warning"; children: ReactNode; className?: string }) {
  const s = {
    error: { bg: "bg-error", icon: "x" as const },
    success: { bg: "bg-success", icon: "check" as const },
    warning: { bg: "bg-warning", icon: "alert" as const },
  }[tone];
  return (
    <p role={tone === "error" ? "alert" : undefined} className={`flex items-center gap-1.5 text-sm text-ink ${className}`}>
      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-pill text-white ${s.bg}`}>
        <StatusIcon name={s.icon} size={12} />
      </span>
      {children}
    </p>
  );
}

export function FormError({ children, className }: { children: ReactNode; className?: string }) {
  return <FormMessage tone="error" className={className}>{children}</FormMessage>;
}

export function FormOk({ children, className }: { children: ReactNode; className?: string }) {
  return <FormMessage tone="success" className={className}>{children}</FormMessage>;
}
