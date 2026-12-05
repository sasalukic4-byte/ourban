"use client";

import { useState, type ReactNode } from "react";

/** On phones a section folds under a button (e.g. filters); from md up it is always shown. */
export function MobileCollapse({ label, defaultOpen = false, children }: { label: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="btn-secondary h-11! w-full justify-between md:hidden">
        {label}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div className={`${open ? "mt-4 block" : "hidden"} md:mt-0 md:block`}>{children}</div>
    </div>
  );
}
