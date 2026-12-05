"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Simple polling so both sides see new messages / status changes without reloading.
 * Conscious simplification: production would use WebSockets or SSE.
 * Skips refresh while the user is typing, so the input is never interrupted.
 */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      const el = document.activeElement as HTMLInputElement | null;
      const typing = el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT") && el.value;
      if (!document.hidden && !typing) router.refresh();
    }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}
