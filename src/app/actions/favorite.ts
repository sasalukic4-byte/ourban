"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { hasPass } from "@/lib/pass";
import { maskContactInfo } from "@/lib/privacy";
import { parseProfile, parseTags, type Profile } from "@/lib/matching";
import { FAVORITE_MAX, FAVORITE_MIN, pickFavorite, type FavoriteTourInput, type ScoredTour } from "@/lib/favorite";
import { getT } from "@/i18n/server";
import type { T } from "@/i18n/server";

/** Heart toggle from a form with a hidden "tourId" (detail page, saved list). */
export async function toggleSaveTour(formData: FormData) {
  await toggleSaved(formData.get("tourId"));
}

/** Heart toggle bound to a tour id: the catalog card sits inside the compare form, so it posts via formAction. */
export async function toggleSaveTourId(tourId: string) {
  await toggleSaved(tourId);
}

async function toggleSaved(raw: unknown) {
  const user = await requireUser("EXPLORER");
  const id = z.string().min(1).max(40).safeParse(raw);
  if (!id.success) return;
  const where = { userId_tourId: { userId: user.id, tourId: id.data } };
  const existing = await db.savedTour.findUnique({ where, select: { id: true } });
  if (existing) {
    await db.savedTour.delete({ where });
  } else {
    const tour = await db.tour.findUnique({ where: { id: id.data }, select: { id: true } });
    if (!tour) return;
    await db.savedTour.create({ data: { userId: user.id, tourId: tour.id } });
  }
  revalidatePath("/guided");
  revalidatePath(`/guided/${id.data}`);
  revalidatePath("/guided/favorite");
}

export type FavoriteResult =
  | {
      ok: true;
      tourId: string;
      title: string;
      reason: string;
      warnings: string[];
      source: "ai" | "rules";
      noProfile: boolean;
      ranking: { id: string; title: string }[];
    }
  | { ok: false; error: string }
  | undefined;

const API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-haiku-5-5";

type ApiResponse = { content?: { type: string; text?: string }[]; stop_reason?: string };
const AiAnswer = z.object({ tourId: z.string(), reason: z.string().min(1).max(600), warnings: z.array(z.string().max(300)).max(5).default([]) });

/**
 * One Claude call. Only preferences and review texts (contacts masked) go out: no names, no titles,
 * tours are aliased T1..T5. Returns null on any problem, so the caller uses the deterministic pick.
 */
async function askClaude(profile: Profile | null, tours: FavoriteTourInput[], lang: string) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const alias = new Map(tours.map((t, i) => [`T${i + 1}`, t.id]));
  const payload = {
    preferences: profile
      ? { interests: profile.interests, tempo1to5: profile.tempo, budget1to3: profile.budget, timeOfDay1to5: profile.timeOfDay, group: profile.group }
      : null,
    tours: tours.map((t, i) => ({
      tourId: `T${i + 1}`,
      tags: parseTags(t.tags),
      durationMinutes: t.durationMinutes,
      maxGroup: t.maxGroup,
      priceEur: t.price,
      reviews: t.reviews.slice(0, 15).map((r) => ({ rating: r.rating, text: maskContactInfo(r.text).text.slice(0, 400) })),
    })),
  };
  const system =
    "You help a traveller choose one guided tour. You get the traveller's quiz preferences and, for each tour, tags (0-3), duration, group size, price and review texts. " +
    "If a tour has no reviews, judge it only by preferences vs tags, duration, group size and price. " +
    `Answer ONLY with JSON: {"tourId": "T1", "reason": "...", "warnings": ["..."]}. reason: one or two short sentences, in ${lang === "en" ? "English" : "Serbian (Latin script)"}, ` +
    "saying why it fits these preferences, based on what reviewers actually say. warnings: 0-3 short honest caveats from the reviews (e.g. late start, crowds), same language. " +
    "Never invent facts that are not in the input.";
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 500,
        thinking: { type: "disabled" },
        output_config: { effort: "low" },
        system,
        messages: [{ role: "user", content: JSON.stringify(payload) }],
      }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("favorite: Messages API error", res.status);
      return null;
    }
    const data = (await res.json()) as ApiResponse;
    if (data.stop_reason === "refusal") return null;
    const text = (data.content ?? [])
      .filter((b) => b.type === "text" && typeof b.text === "string")
      .map((b) => b.text)
      .join("");
    const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
    const parsed = AiAnswer.safeParse(JSON.parse(json));
    if (!parsed.success) return null;
    const tourId = alias.get(parsed.data.tourId);
    if (!tourId) return null;
    return { tourId, reason: parsed.data.reason, warnings: parsed.data.warnings };
  } catch (err) {
    console.error("favorite: request failed", err instanceof Error ? err.name : "unknown");
    return null;
  }
}

/** Reason and warning texts for the deterministic pick. */
function explain(t: T, s: ScoredTour) {
  const reasons = s.reasons.map((r) =>
    r === "match"
      ? t("guided.favorite.reasons.match", { cats: s.categories.map((c) => t(`common.cat.${c}`)).join(", ") })
      : t(`guided.favorite.reasons.${r}`),
  );
  const warnings = s.warnings.map((w) => t(`guided.favorite.warnings.${w.code}`, { n: w.n }));
  const text = reasons.join("; ");
  return { reason: text.charAt(0).toUpperCase() + text.slice(1) + ".", warnings };
}

/** "Lični favorit" (City Pass): out of 3-5 saved tours, one pick with reasons and warnings. */
export async function pickPersonalFavorite(_prev: FavoriteResult, formData: FormData): Promise<FavoriteResult> {
  const user = await requireUser("EXPLORER");
  const { t, lang } = await getT();
  if (!hasPass(user)) return { ok: false, error: t("guided.favorite.errPass") };
  const ids = [...new Set(formData.getAll("ids").map(String))];
  if (ids.length < FAVORITE_MIN || ids.length > FAVORITE_MAX) return { ok: false, error: t("guided.favorite.errCount") };

  const saved = await db.savedTour.findMany({
    where: { userId: user.id, tourId: { in: ids } },
    include: {
      tour: {
        select: {
          id: true,
          title: true,
          tags: true,
          durationMinutes: true,
          maxGroup: true,
          price: true,
          reviews: { orderBy: { createdAt: "desc" }, take: 30, select: { rating: true, text: true } },
        },
      },
    },
  });
  if (saved.length < FAVORITE_MIN) return { ok: false, error: t("guided.favorite.errCount") };
  const tours: FavoriteTourInput[] = saved.map((s) => s.tour);
  const profile = parseProfile(user.profile);

  const rules = pickFavorite(profile, tours)!;
  const titleOf = new Map(tours.map((x) => [x.id, x.title]));
  const ai = await askClaude(profile, tours, lang);
  if (ai) {
    return {
      ok: true,
      tourId: ai.tourId,
      title: titleOf.get(ai.tourId)!,
      reason: ai.reason,
      warnings: ai.warnings,
      source: "ai",
      noProfile: !profile,
      ranking: rules.ranked.filter((r) => r.id !== ai.tourId).map((r) => ({ id: r.id, title: r.title })),
    };
  }
  const { reason, warnings } = explain(t, rules.best);
  return {
    ok: true,
    tourId: rules.best.id,
    title: rules.best.title,
    reason,
    warnings,
    source: "rules",
    noProfile: !profile,
    ranking: rules.ranked.slice(1).map((r) => ({ id: r.id, title: r.title })),
  };
}
