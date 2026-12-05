/** Shared helpers for prisma/seed.ts and prisma/demo-extra.ts (demo data only). */
import type { Interests, Profile, MeetupStyle, GroupSize } from "../src/lib/matching";

export const H = 3600_000;
export const DAY = 24 * H;
export const now = new Date();

export function at(daysFromNow: number, hour: number, minute = 0) {
  const d = new Date(now.getTime() + daysFromNow * DAY);
  d.setHours(hour, minute, 0, 0);
  return d;
}

export function prof(
  i: Partial<Interests>,
  s: { tempo?: number; timeOfDay?: number; budget?: number; classicHidden?: number; spontaneity?: number; styles: MeetupStyle[]; group?: GroupSize },
): string {
  const interests: Interests = { food: 0, nightlife: 0, history: 0, art: 0, nature: 0, sport: 0, shopping: 0, hidden: 0, ...i };
  const p: Profile = {
    interests,
    tempo: s.tempo ?? 3,
    timeOfDay: s.timeOfDay ?? 3,
    budget: s.budget ?? 2,
    classicHidden: s.classicHidden ?? 3,
    spontaneity: s.spontaneity ?? 3,
    styles: s.styles,
    group: s.group ?? "solo",
  };
  return JSON.stringify(p);
}

export const avail = (days: number[], times: string[], maxPerWeek = 3) => JSON.stringify({ days, times, maxPerWeek });
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export type InsiderSeed = {
  email: string;
  name: string;
  avatar: string;
  city: string;
  neighborhood: string;
  gender: string;
  bio: string;
  languages: string;
  level: number;
  founding?: boolean;
  acceptsNew?: boolean;
  video?: string;
  phone: string;
  profile: string;
  availability: string;
  /** points earned before the demo history (older than 90 days) */
  pastPoints: number;
};

/** Level 2 facts we keep (never the document): path, date, check ID, 18+, issuing country. */
export function verified(path: "A" | "B" | "DOC", daysAgo: number, docCountry: string) {
  const when = at(daysAgo, 10);
  return {
    verificationPath: path,
    verifiedAt: when,
    verificationCheckId: path === "B" ? "team:admin@demo.rs" : `didit-sandbox-${Math.abs(daysAgo)}${docCountry}`,
    ageOver18: true,
    docCountry,
  };
}
