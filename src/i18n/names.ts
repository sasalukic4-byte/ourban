/**
 * Product names in ONE place ("Nazivi u aplikaciji" in the concept doc): app OURBAN,
 * roles Wanderer (traveller), Ourbanite (local), Pathmaker (agency or licensed guide).
 * Change them here and the whole app follows, in both languages.
 * Serbian case endings are written straight after the token ({insider}a); format.ts
 * adds the hyphen the doc asks for ("Ourbanite-a", "Ourbanite-i"). Every dictionary string can use
 * {app}, {explorer}, {explorers}, {insider}, {insiders}, {proGuide}, {proGuides},
 * {goLocal}, {guided}, {cityPass}, {points}.
 */
export const NAMES = {
  sr: {
    app: "OURBAN",
    explorer: "Wanderer",
    explorers: "Wandereri",
    insider: "Ourbanite",
    insiders: "Ourbanite-i",
    proGuide: "Pathmaker",
    proGuides: "Pathmakeri",
    goLocal: "Go Local",
    guided: "Guided",
    cityPass: "City Pass",
    points: "Ourbanite bodovi",
  },
  en: {
    app: "OURBAN",
    explorer: "Wanderer",
    explorers: "Wanderers",
    insider: "Ourbanite",
    insiders: "Ourbanites",
    proGuide: "Pathmaker",
    proGuides: "Pathmakers",
    goLocal: "Go Local",
    guided: "Guided",
    cityPass: "City Pass",
    points: "Ourbanite Points",
  },
} as const;

export type Lang = keyof typeof NAMES;
export const LANGS: Lang[] = ["sr", "en"];
export function isLang(v: unknown): v is Lang {
  return v === "sr" || v === "en";
}
