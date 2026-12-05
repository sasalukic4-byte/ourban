/**
 * One account can be both a Wanderer (EXPLORER) and an Ourbanite (INSIDER).
 * `role` is the active mode (everything in the app keys on it); `roles` lists every meetup role the person holds.
 * Switching mode parks the active city: Ourbanite = the city you live in (homeCity), Wanderer = where you travel (tripCity).
 */
export const MEET_ROLES = ["EXPLORER", "INSIDER"] as const;
export type MeetRole = (typeof MEET_ROLES)[number];

export function isMeetRole(r: unknown): r is MeetRole {
  return r === "EXPLORER" || r === "INSIDER";
}

/** Meetup roles held. Older accounts have an empty `roles`, so they hold just their `role`. */
export function meetRoles(u: { role: string; roles?: string | null }): MeetRole[] {
  const listed = (u.roles ?? "").split(",").map((s) => s.trim()).filter(isMeetRole);
  const all = isMeetRole(u.role) ? [u.role, ...listed] : listed;
  return MEET_ROLES.filter((r) => all.includes(r));
}

export function hasRole(u: { role: string; roles?: string | null }, r: MeetRole) {
  return meetRoles(u).includes(r);
}

export function isDual(u: { role: string; roles?: string | null }) {
  return meetRoles(u).length === 2;
}

/** The other meetup role (for "become an Ourbanite too" / "switch to Wanderer"). */
export function otherRole(r: MeetRole): MeetRole {
  return r === "EXPLORER" ? "INSIDER" : "EXPLORER";
}

/**
 * City fields for switching the active mode to `to`: park the current city on the side it belongs to
 * and bring back the one saved for the target mode (falls back to the current city).
 */
export function citySwap(u: { role: string; city: string; homeCity?: string | null; tripCity?: string | null }, to: MeetRole) {
  if (u.role === to) return {};
  if (to === "INSIDER") return { tripCity: u.city, city: u.homeCity ?? u.city };
  return { homeCity: u.city, city: u.tripCity ?? u.city };
}

/** The city someone lives in as an Ourbanite, whichever mode is active. */
export function ourbaniteCity(u: { role: string; city: string; homeCity?: string | null }) {
  return u.role === "INSIDER" ? u.city : (u.homeCity ?? u.city);
}
