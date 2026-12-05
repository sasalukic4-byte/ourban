"use client";

import { useEffect } from "react";

const PICKER_TYPES = new Set(["date", "time", "datetime-local", "month", "week"]);

/**
 * Native date/time fields open their calendar only from the small icon in Chrome and Edge.
 * This makes a click anywhere in the field open it (showPicker), on every page, without changing each form.
 */
export function PickerOpener() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const el = e.target;
      if (!(el instanceof HTMLInputElement) || !PICKER_TYPES.has(el.type) || el.disabled || el.readOnly) return;
      try {
        el.showPicker?.();
      } catch {
        /* not allowed in this context (e.g. cross-origin frame): the icon still works */
      }
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
