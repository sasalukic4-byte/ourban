"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CITY_INFO, areasFor, isCity } from "@/lib/cities";
import { DIMENSIONS } from "@/lib/matching";
import { contentFlags, maskContactInfo } from "@/lib/privacy";
import { countSentences, distanceMeters, DUPLICATE_RADIUS_M, POINTS } from "@/lib/rules";
import { FREE_HIDDEN_SPOTS, hasPass } from "@/lib/pass";
import { awardPoints } from "@/lib/queries";
import { getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import { contentLockedUntil } from "@/app/insider/content-lock";
import type { FormState } from "./auth";

export type SpotFormState = (FormState & { flags?: string[] }) | undefined;

const SpotSchema = z.object({
  title: z.string().trim().min(4).max(80),
  category: z.enum(DIMENSIONS),
  area: z.string().trim().min(1),
  description: z.string().trim().min(60).max(800),
  photo: z.string().trim().min(1).max(8),
  lat: z.coerce.number(),
  lng: z.coerce.number(),
});

/**
 * Ourbanite adds a hidden spot. Automatic checks before saving (concept doc, "Provera sadržaja"):
 * required fields (name, category, 2+ sentences, map point, photo), exact duplicate name in the city,
 * content lock (3 rejections in 30 days), and flags stored for the moderator: contacts, profanity,
 * ads, vague description ("AI ocena opisa" heuristic) and a possible duplicate within ~100 m. Saved as PENDING:
 * points only after a moderator approves it.
 */
export async function createSpot(_prev: SpotFormState, formData: FormData): Promise<SpotFormState> {
  const user = await requireUser("INSIDER");
  const { t, lang } = await getT();

  const locked = await contentLockedUntil(user.id);
  if (locked) return { error: t("spots.add.errLocked", { date: formatDate(locked, lang) }) };

  const parsed = SpotSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const field = String(parsed.error.issues[0].path[0] ?? "");
    const map: Record<string, string> = {
      title: t("spots.add.errTitle"),
      description: t("spots.add.errDescription"),
      category: t("spots.add.errCategory"),
      area: t("spots.add.errArea"),
    };
    return { error: map[field] ?? t("common.errors.required") };
  }
  const d = parsed.data;
  if (!areasFor(user.city).includes(d.area)) return { error: t("spots.add.errArea") };
  if (countSentences(d.description) < 2) return { error: t("spots.add.errDescription") };

  // Map point must be inside the city's bounds
  const b = isCity(user.city) ? CITY_INFO[user.city].bounds : null;
  if (!b || d.lat < b.latMin || d.lat > b.latMax || d.lng < b.lngMin || d.lng > b.lngMax) return { error: t("common.errors.required") };

  const sameCity = await db.hiddenSpot.findMany({ where: { city: user.city, status: { not: "REJECTED" } }, select: { title: true, lat: true, lng: true } });
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  if (sameCity.some((s) => norm(s.title) === norm(d.title))) return { error: t("spots.add.errDuplicate") };

  // Automatic checks (stored for the moderator; the entry is still saved as PENDING):
  // contacts / profanity / ads, "AI ocena opisa" (vague text), and a possible duplicate within ~100 m.
  const flags = contentFlags(`${d.title}\n${d.description}`, { description: d.description });
  if (sameCity.some((s) => distanceMeters(s, d) < DUPLICATE_RADIUS_M)) flags.push("duplicate");
  await db.hiddenSpot.create({
    data: {
      authorId: user.id,
      city: user.city,
      area: d.area,
      title: maskContactInfo(d.title).text,
      description: maskContactInfo(d.description).text,
      category: d.category,
      photo: d.photo,
      lat: d.lat,
      lng: d.lng,
      status: "PENDING",
      autoFlags: flags.join(","),
    },
  });
  revalidatePath("/spots");
  return { ok: true, flags };
}

/** Explorer saves / unsaves a spot. 5 saves pay the author a one-time bonus (atomic flag). */
export async function toggleSave(formData: FormData) {
  const user = await requireUser("EXPLORER");
  const spotId = z.string().min(1).safeParse(formData.get("spotId"));
  if (!spotId.success) return;
  const spot = await db.hiddenSpot.findUnique({ where: { id: spotId.data } });
  if (!spot || spot.status !== "APPROVED") return;

  // Free tier may only interact with the spots it can see.
  if (!hasPass(user)) {
    const visible = await db.hiddenSpot.findMany({
      where: { city: spot.city, status: "APPROVED" },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: FREE_HIDDEN_SPOTS,
      select: { id: true },
    });
    if (!visible.some((v) => v.id === spot.id)) return;
  }

  await db.$transaction(async (tx) => {
    const existing = await tx.savedSpot.findUnique({ where: { userId_spotId: { userId: user.id, spotId: spot.id } } });
    if (existing) {
      await tx.savedSpot.delete({ where: { id: existing.id } });
      return;
    }
    await tx.savedSpot.create({ data: { userId: user.id, spotId: spot.id } });
    const saves = await tx.savedSpot.count({ where: { spotId: spot.id } });
    if (saves >= POINTS.spotSavesThreshold) {
      const claimed = await tx.hiddenSpot.updateMany({ where: { id: spot.id, saveBonusPaid: false }, data: { saveBonusPaid: true } });
      if (claimed.count === 1) await awardPoints(tx, spot.authorId, POINTS.spotSaves, "SPOT_SAVES", spot.id);
    }
  });
  revalidatePath("/spots");
}
