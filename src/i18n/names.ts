/**
 * Product names in ONE place. The team has not picked final names yet
 * (see "Nazivi u aplikaciji" in the concept doc): change them here and the
 * whole app follows, in both languages. Every dictionary string can use
 * {app}, {explorer}, {explorers}, {insider}, {insiders}, {proGuide}, {proGuides},
 * {goLocal}, {guided}, {cityPass}, {points}.
 */
export const NAMES = {
  sr: {
    app: "Lokalac",
    explorer: "Explorer",
    explorers: "Exploreri",
    insider: "Insider",
    insiders: "Insideri",
    proGuide: "Pro Guide",
    proGuides: "Pro Guide-ovi",
    goLocal: "Go Local",
    guided: "Guided",
    cityPass: "City Pass",
    points: "Insider bodovi",
  },
  en: {
    app: "Lokalac",
    explorer: "Explorer",
    explorers: "Explorers",
    insider: "Insider",
    insiders: "Insiders",
    proGuide: "Pro Guide",
    proGuides: "Pro Guides",
    goLocal: "Go Local",
    guided: "Guided",
    cityPass: "City Pass",
    points: "Insider Points",
  },
} as const;

export type Lang = keyof typeof NAMES;
export const LANGS: Lang[] = ["sr", "en"];
export function isLang(v: unknown): v is Lang {
  return v === "sr" || v === "en";
}
