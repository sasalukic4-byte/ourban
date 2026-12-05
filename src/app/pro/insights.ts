import "server-only";
import { db } from "@/lib/db";
import { MIN_GROUP_SIZE, safeCounts } from "@/lib/insights";
import { DIMENSIONS, parseLanguages, parseProfile, parseTags, type Dimension } from "@/lib/matching";

/**
 * "Besplatni mesečni uvidi (3)" for a Pathmaker: anonymous aggregates of consenting Wanderers
 * (dataConsent) in the agency's city. Every group under MIN_GROUP_SIZE is dropped (safeCounts),
 * no individual is ever visible. The full report is a paid product (100 €/month).
 */
export async function freeInsights(agency: { id: string; city: string }) {
  const [wanderers, tours] = await Promise.all([
    db.user.findMany({
      where: { role: "EXPLORER", dataConsent: true, city: agency.city },
      select: { profile: true, languages: true },
    }),
    db.tour.findMany({
      where: { agencyId: agency.id },
      select: {
        id: true,
        title: true,
        category: true,
        tags: true,
        languages: true,
        opens: true,
        _count: { select: { bookings: { where: { status: { in: ["PENDING", "CONFIRMED"] } } } } },
      },
    }),
  ]);

  // 1. Top interests (multi-label: everyone with interest >= 2 in a category) vs the agency's tours
  const interestLabels: string[] = [];
  for (const w of wanderers) {
    const p = parseProfile(w.profile);
    if (!p) continue;
    for (const d of DIMENSIONS) if (p.interests[d] >= 2) interestLabels.push(d);
  }
  const covered = new Set<Dimension>();
  for (const t of tours) {
    covered.add(t.category as Dimension);
    const tags = parseTags(t.tags);
    for (const d of DIMENSIONS) if (tags[d] >= 2) covered.add(d);
  }
  const interests = safeCounts(interestLabels)
    .slice(0, 3)
    .map((x) => ({ cat: x.label as Dimension, n: x.count, has: covered.has(x.label as Dimension) }));

  // 2. Own tours opened often (MIN_GROUP_SIZE+ opens) but rarely booked (under 5%)
  const viewed = tours
    .filter((t) => t.opens >= MIN_GROUP_SIZE && t._count.bookings / t.opens < 0.05)
    .sort((a, b) => b.opens - a.opens)
    .slice(0, 3)
    .map((t) => ({ id: t.id, title: t.title, opens: t.opens, bookings: t._count.bookings }));

  // 3. Languages Wanderers speak that none of the agency's tours offer
  const offered = new Set(tours.flatMap((t) => parseLanguages(t.languages)));
  const langs = safeCounts(wanderers.flatMap((w) => parseLanguages(w.languages)))
    .filter((x) => !offered.has(x.label))
    .slice(0, 3)
    .map((x) => ({ lang: x.label, n: x.count }));

  return { enough: wanderers.length >= MIN_GROUP_SIZE, min: MIN_GROUP_SIZE, interests, viewed, langs };
}
