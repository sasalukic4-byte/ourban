/** Cities the platform currently covers. Adding a city = adding a line here + onboarding locals/agencies. */
export const CITIES = ["Beograd", "Novi Sad", "Niš", "Kragujevac", "Subotica"] as const;
export type City = (typeof CITIES)[number];

export function isCity(s: unknown): s is City {
  return typeof s === "string" && (CITIES as readonly string[]).includes(s);
}
