import { NAMES, type Lang } from "./names";

export type Vars = Record<string, string | number>;

/** Serbian plural form index: 0 = one (1, 21...), 1 = few (2-4, 22-24...), 2 = many. */
function srPlural(n: number) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (b === 1 && a !== 11) return 0;
  if (b >= 2 && b <= 4 && (a < 12 || a > 14)) return 1;
  return 2;
}

/**
 * Fills a dictionary string.
 *   {name}            -> vars.name, or a product name from NAMES
 *   {n:tura|ture|tura} -> plural form for vars.n (sr: one|few|many, en: one|other)
 */
export function interpolate(template: string, lang: Lang, vars: Vars = {}): string {
  const names = NAMES[lang] as Record<string, string>;
  // Pass 1: product names, so they can also appear inside plural forms: {n:{insider}|{insider}a}
  const named = template.replace(/\{(\w+)\}/g, (whole, key: string) => (!(key in vars) && key in names ? names[key] : whole));
  // Pass 2: variables and plurals
  const filled = named.replace(/\{(\w+)(?::([^}]*))?\}/g, (whole, key: string, forms?: string) => {
    if (forms !== undefined) {
      const n = Number(vars[key] ?? 0);
      const list = forms.split("|");
      const idx = lang === "sr" ? srPlural(n) : n === 1 ? 0 : 1;
      return list[Math.min(idx, list.length - 1)] ?? "";
    }
    if (key in vars) return String(vars[key]);
    if (key in names) return names[key];
    return whole;
  });
  return lang === "sr" ? srNameEndings(filled) : filled;
}

/** Serbian: a name ending in a vowel takes its case ending after a hyphen ("Ourbanite-a", "Ourbanite-ima"). */
function srNameEndings(text: string) {
  return text.replace(/\b(Ourbanite)(?=[a-zčćšžđ])/g, "$1-");
}

export function locale(lang: Lang) {
  return lang === "sr" ? "sr-Latn-RS" : "en-GB";
}

const MONTHS: Record<Lang, string[]> = {
  sr: ["januar", "februar", "mart", "april", "maj", "jun", "jul", "avgust", "septembar", "oktobar", "novembar", "decembar"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

/** "avgust 2026" / "August 2026", identical on server and client (Intl output differs between Node and browsers). */
export function formatMonthYear(d: Date, lang: Lang) {
  return `${MONTHS[lang][d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDate(d: Date, lang: Lang) {
  return d.toLocaleDateString(locale(lang), { weekday: "short", day: "numeric", month: "long" });
}

export function formatDateTime(d: Date, lang: Lang) {
  return d.toLocaleString(locale(lang), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function formatTime(d: Date, lang: Lang) {
  return d.toLocaleTimeString(locale(lang), { hour: "2-digit", minute: "2-digit" });
}

export function formatDuration(min: number, lang: Lang) {
  if (min >= 1440) {
    const days = Math.round(min / 1440);
    return lang === "sr" ? `${days} ${days === 1 ? "dan" : "dana"}` : `${days} ${days === 1 ? "day" : "days"}`;
  }
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}min` : `${h}h`;
}

export function formatEur(n: number) {
  return `${n.toFixed(n % 1 === 0 ? 0 : 2)} €`;
}
