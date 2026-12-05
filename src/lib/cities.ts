/** Cities the platform covers. Adding a city = a line here + onboarding Insiders and Pro Guides. */
export const CITIES = ["Beograd", "Novi Sad", "Niš", "Kragujevac", "Subotica"] as const;
export type City = (typeof CITIES)[number];

export function isCity(s: unknown): s is City {
  return typeof s === "string" && (CITIES as readonly string[]).includes(s);
}

/** Neighbourhoods (Insider profile, leaderboard by area) and map bounds for the schematic map. */
export const CITY_INFO: Record<City, { areas: string[]; bounds: { latMin: number; latMax: number; lngMin: number; lngMax: number } }> = {
  Beograd: {
    areas: ["Dorćol", "Savamala", "Vračar", "Zemun", "Stari grad", "Novi Beograd", "Ada Ciganlija"],
    bounds: { latMin: 44.775, latMax: 44.85, lngMin: 20.38, lngMax: 20.5 },
  },
  "Novi Sad": {
    areas: ["Stari grad", "Petrovaradin", "Liman", "Podbara", "Štrand"],
    bounds: { latMin: 45.235, latMax: 45.265, lngMin: 19.82, lngMax: 19.87 },
  },
  Niš: {
    areas: ["Centar", "Tvrđava", "Kopitareva", "Medijana", "Ćele kula"],
    bounds: { latMin: 43.305, latMax: 43.33, lngMin: 21.87, lngMax: 21.93 },
  },
  Kragujevac: {
    areas: ["Centar", "Šumarice", "Stanovo"],
    bounds: { latMin: 44.0, latMax: 44.03, lngMin: 20.89, lngMax: 20.94 },
  },
  Subotica: {
    areas: ["Centar", "Palić", "Prozivka"],
    bounds: { latMin: 46.09, latMax: 46.12, lngMin: 19.64, lngMax: 19.79 },
  },
};

export function areasFor(city: string): string[] {
  return isCity(city) ? CITY_INFO[city].areas : [];
}
