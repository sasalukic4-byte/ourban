import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { statsForOne } from "@/lib/queries";

/** Verification code printed on the engagement certificate: short hash of the user id (not reversible). */
export function certCode(userId: string) {
  return createHash("sha256").update(`cert:${userId}`).digest("hex").slice(0, 12).toUpperCase();
}

/**
 * Public certificate facts for one Ourbanite (DB role "INSIDER"). No contact data:
 * name, city, member since, hosted Wanderers, hours, languages, rating and badges only.
 */
export async function certFacts(user: { id: string; city: string }) {
  const [held, stats] = await Promise.all([
    db.meetup.findMany({ where: { insiderId: user.id, status: "COMPLETED" }, select: { explorerId: true, startsAt: true, endsAt: true } }),
    statsForOne(user.id, user.city),
  ]);
  const explorers = new Set(held.map((m) => m.explorerId)).size;
  const hours = Math.round(held.reduce((s, m) => s + (m.startsAt && m.endsAt ? (m.endsAt.getTime() - m.startsAt.getTime()) / 3600_000 : 0), 0));
  return { explorers, hours, rating: stats.reviewCount ? stats.avgRating : null, badges: stats.badges };
}

/** Finds the Ourbanite behind a code. The hash is one-way, so we compare against every Ourbanite (fine at MVP scale). */
export async function findByCertCode(code: string) {
  const wanted = code.trim().toUpperCase();
  if (!/^[0-9A-F]{12}$/.test(wanted)) return null;
  const insiders = await db.user.findMany({
    where: { role: "INSIDER" },
    select: { id: true, name: true, avatar: true, city: true, languages: true, createdAt: true, suspendedUntil: true },
  });
  const found = insiders.find((u) => certCode(u.id) === wanted);
  // A permanently banned account's certificate no longer validates.
  if (!found || (found.suspendedUntil && found.suspendedUntil.getFullYear() >= 2999)) return null;
  return found;
}

/** Absolute URL of the public check page, built from the request host (no external service). */
export async function certUrl(code: string) {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}/cert/${code}`;
}

/**
 * QR code as an inline SVG string, generated locally (no network call).
 * The library needs literal colors; a QR code must stay dark on white in both themes so scanners read it,
 * so these are the brand ink and white values from globals.css, not theme variables.
 */
export function qrSvg(text: string) {
  return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#29252f", light: "#ffffff" } });
}
