import "server-only";
import { hasRole } from "@/lib/roles";
import { db } from "@/lib/db";
import { FREE_REQUESTS_PER_TRIP, hasPass } from "@/lib/pass";
import { isSuspended } from "@/lib/rules";
import { isBlockedBetween } from "@/lib/queries";

export type GateReason =
  | "noProfile"
  | "level"
  | "suspended"
  | "conduct"
  | "blocked"
  | "insiderUnavailable"
  | "notAcceptingNew"
  | "openRequest"
  | "docOnly"
  | "freeLimit";

type ExplorerLike = {
  id: string;
  profile: string | null;
  verificationLevel: number;
  /** "DOC" = document only: may request only Ourbanites who accept that */
  verificationPath: string | null;
  suspendedUntil: Date | null;
  conductAcceptedAt: Date | null;
  passUntil: Date | null;
  tripStart: Date | null;
  tripEnd: Date | null;
};

type InsiderLike = {
  id: string;
  role: string;
  roles?: string | null;
  verificationLevel: number;
  suspendedUntil: Date | null;
  acceptsNewExplorers: boolean;
  acceptsDocOnly: boolean;
};

/** Go Local requests used in the current trip (declined ones do not count, the Explorer may try someone else). */
export async function requestsThisTrip(explorer: ExplorerLike) {
  const since = explorer.tripStart ?? new Date(Date.now() - 14 * 86400_000);
  const where = explorer.tripStart && explorer.tripEnd
    ? { OR: [{ requestedDate: { gte: explorer.tripStart, lte: explorer.tripEnd } }, { createdAt: { gte: since } }] }
    : { createdAt: { gte: since } };
  return db.meetup.count({ where: { explorerId: explorer.id, status: { not: "DECLINED" }, ...where } });
}

/**
 * Can this Explorer send a Go Local request to this Insider? Checked on the page (to show the
 * right message) and again inside the server action. Order = the most useful message first.
 */
export async function requestGate(
  explorer: ExplorerLike,
  insider: InsiderLike,
): Promise<{ ok: true } | { ok: false; reason: GateReason; meetupId?: string }> {
  if (!explorer.profile) return { ok: false, reason: "noProfile" };
  if (isSuspended(explorer)) return { ok: false, reason: "suspended" };
  if (!hasRole(insider, "INSIDER") || insider.verificationLevel < 2 || isSuspended(insider)) return { ok: false, reason: "insiderUnavailable" };
  if (await isBlockedBetween(explorer.id, insider.id)) return { ok: false, reason: "blocked" };
  const open = await db.meetup.findFirst({
    where: { explorerId: explorer.id, insiderId: insider.id, status: { in: ["PENDING", "PROPOSED", "CONFIRMED"] } },
    select: { id: true },
  });
  if (open) return { ok: false, reason: "openRequest", meetupId: open.id };
  if (explorer.verificationLevel < 2) return { ok: false, reason: "level" };
  if (explorer.verificationPath === "DOC" && !insider.acceptsDocOnly) return { ok: false, reason: "docOnly" };
  if (!insider.acceptsNewExplorers) {
    const held = await db.meetup.count({ where: { explorerId: explorer.id, status: "COMPLETED" } });
    if (held === 0) return { ok: false, reason: "notAcceptingNew" };
  }
  if (!hasPass(explorer) && (await requestsThisTrip(explorer)) >= FREE_REQUESTS_PER_TRIP) return { ok: false, reason: "freeLimit" };
  if (!explorer.conductAcceptedAt) return { ok: false, reason: "conduct" };
  return { ok: true };
}
