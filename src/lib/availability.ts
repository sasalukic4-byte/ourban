/** Insider availability: weekdays, parts of the day and max meetups per week. */

export const TIMES = ["morning", "afternoon", "evening"] as const;
export type TimeOfDay = (typeof TIMES)[number];

export type Availability = { days: number[]; times: TimeOfDay[]; maxPerWeek: number };

export const DEFAULT_AVAILABILITY: Availability = { days: [5, 6, 0], times: ["afternoon", "evening"], maxPerWeek: 2 };

export function parseAvailability(json: string | null | undefined): Availability | null {
  if (!json) return null;
  try {
    const raw = JSON.parse(json) as Partial<Availability>;
    return {
      days: (raw.days ?? []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6),
      times: (raw.times ?? []).filter((t): t is TimeOfDay => (TIMES as readonly string[]).includes(t)),
      maxPerWeek: Math.min(14, Math.max(1, Math.round(Number(raw.maxPerWeek) || 2))),
    };
  } catch {
    return null;
  }
}

/** Does the Explorer's trip overlap with any weekday the Insider is available? (No trip dates = no filter.) */
export function tripOverlaps(tripStart: Date | null, tripEnd: Date | null, a: Availability | null): boolean {
  if (!tripStart || !tripEnd || !a) return true;
  if (a.days.length === 0) return false;
  const day = new Date(tripStart);
  day.setHours(12, 0, 0, 0);
  for (let i = 0; i < 21 && day <= tripEnd; i++) {
    if (a.days.includes(day.getDay())) return true;
    day.setDate(day.getDate() + 1);
  }
  return false;
}

export function dayAvailable(date: Date, a: Availability | null) {
  return !a || a.days.includes(date.getDay());
}
