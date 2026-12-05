"use client";

/**
 * "Phone view" on a computer: shows the current page inside a phone-sized frame (375 x 812). The frame is an
 * iframe, so the page really gets a phone-width viewport and its mobile layout, bottom bar included.
 * Hidden on phones and inside the frame itself.
 */
import { useEffect, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
const inFrame = () => window.self !== window.top;

export function PhonePreview({ label, closeLabel }: { label: string; closeLabel: string }) {
  // The page to show; set when opening (current address), null = closed
  const [src, setSrc] = useState<string | null>(null);
  const open = src !== null;
  const setOpen = (v: boolean) => setSrc(v ? location.pathname + location.search : null);
  const framed = useSyncExternalStore(subscribe, inFrame, () => false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  if (framed) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={label}
        aria-label={label}
        className="hidden h-11 w-11 cursor-pointer items-center justify-center rounded-pill border border-line bg-raised text-ink md:flex"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
          <path d="M11 18.5h2" />
        </svg>
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 p-4" role="dialog" aria-modal="true" aria-label={label}>
          <button type="button" aria-label={closeLabel} onClick={() => setOpen(false)} className="sheet-backdrop absolute inset-0 cursor-default bg-black/60" />
          <div className="relative flex items-center gap-3 text-sm font-semibold text-white">
            {label}
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary h-9!">
              {closeLabel}
            </button>
          </div>
          {/* Phone frame: 375 x 812 viewport, scaled down on short screens */}
          <div className="relative overflow-hidden rounded-[44px] border-[10px] border-ink bg-surface shadow-raised" style={{ width: 395, height: "min(832px, calc(100svh - 6rem))" }}>
            <iframe src={src ?? undefined} title={label} className="h-full w-full border-0" style={{ width: 375 }} />
          </div>
        </div>
      )}
    </>
  );
}
