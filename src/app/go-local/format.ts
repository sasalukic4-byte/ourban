import type { Lang } from "@/i18n/names";

/** "35 min" / "3 h" for response times. */
export function formatMinutes(min: number | null, lang: Lang): string | null {
  if (min === null) return null;
  if (min < 60) return `${Math.max(1, Math.round(min))} min`;
  const h = Math.round(min / 60);
  return lang === "sr" ? `${h} h` : `${h} h`;
}
