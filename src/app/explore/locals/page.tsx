import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { matchUsers } from "@/lib/queries";
import { DIMENSIONS, DIMENSION_EMOJI, DIMENSION_LABELS, type Dimension } from "@/lib/matching";
import { CategoryChip, Languages, MatchBadge, Stars, VerifiedBadge } from "@/components/ui";
import { CityPicker } from "@/components/city-picker";

export default async function LocalsPage({ searchParams }: PageProps<"/explore/locals">) {
  const user = await requireUser("TOURIST");
  if (!user.interests) redirect("/quiz");
  const sp = await searchParams;
  const category = DIMENSIONS.includes(sp.category as Dimension) ? (sp.category as Dimension) : null;
  const verifiedOnly = sp.verified === "1";

  // One query for hosts in the tourist's destination + their active experiences + ratings (no N+1).
  const hosts = await db.user.findMany({
    where: {
      role: "LOCAL",
      city: user.city,
      interests: { not: null },
      ...(verifiedOnly ? { verified: true } : {}),
      experiences: { some: { active: true, ...(category ? { category } : {}) } },
    },
    select: {
      id: true, name: true, avatar: true, bio: true, languages: true, interests: true, verified: true,
      experiences: { where: { active: true } },
      reviewsReceived: { select: { rating: true } },
    },
  });

  const ranked = hosts
    .map((h) => {
      const m = matchUsers(user, h)!;
      const count = h.reviewsReceived.length;
      const avg = count ? h.reviewsReceived.reduce((s, r) => s + r.rating, 0) / count : 0;
      return { ...h, match: m, rating: { avg, count } };
    })
    .sort((a, b) => b.match.score - a.match.score);

  const filterHref = (c: string | null, v = verifiedOnly) => {
    const p = new URLSearchParams();
    if (c) p.set("category", c);
    if (v) p.set("verified", "1");
    const s = p.toString();
    return s ? `/explore/locals?${s}` : "/explore/locals";
  };

  return (
    <div className="space-y-6">
      <Link href="/explore" className="text-sm text-muted underline">← nazad na izbor</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">Lokalci: {user.city}</h1>
          <p className="text-muted">
            Besplatno druženje sa ljudima koji tu žive. Sortirano po poklapanju. <Link href="/quiz" className="underline">Ponovi igru</Link>
          </p>
        </div>
        <CityPicker current={user.city} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={filterHref(null)} className={`rounded-full border px-3 py-1.5 text-sm ${!category ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
          Sve
        </Link>
        {DIMENSIONS.map((d) => (
          <Link key={d} href={filterHref(d)} className={`rounded-full border px-3 py-1.5 text-sm ${category === d ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
            {DIMENSION_EMOJI[d]} {DIMENSION_LABELS[d]}
          </Link>
        ))}
        <Link href={filterHref(category, !verifiedOnly)} className={`rounded-full border px-3 py-1.5 text-sm ${verifiedOnly ? "border-ok bg-ok text-white" : "border-line bg-white"}`}>
          ✔ samo verifikovani
        </Link>
      </div>

      {ranked.length === 0 && (
        <div className="card text-muted">
          Još nema lokalaca u gradu {user.city} za ovaj filter.{" "}
          <Link href="/agencies" className="text-brand underline">Pogledaj proverene agencije →</Link>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {ranked.map((h) => (
          <Link key={h.id} href={`/hosts/${h.id}`} className="card flex flex-col gap-3 transition hover:border-brand hover:shadow-md">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-soft text-3xl">{h.avatar}</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-semibold">{h.name}</span>
                  <Stars {...h.rating} />
                </div>
                <VerifiedBadge verified={h.verified} />
                <div><Languages value={h.languages} /></div>
              </div>
              <MatchBadge score={h.match.score} />
            </div>
            <p className="rounded-xl bg-brand-soft/60 px-3 py-2 text-sm">💡 {h.match.reason}</p>
            <p className="line-clamp-2 text-sm text-muted">{h.bio}</p>
            <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-3">
              {h.experiences.slice(0, 2).map((e) => (
                <CategoryChip key={e.id} category={e.category} />
              ))}
              <span className="ml-auto text-sm font-semibold text-ok">besplatno</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
