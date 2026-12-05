import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { GO_LOCAL_CATEGORIES, isGoLocalCategory, rankInsiders } from "@/lib/golocal";
import { DIMENSIONS, DIMENSION_EMOJI, parseProfile } from "@/lib/matching";
import { SPONSORED, hasPass } from "@/lib/pass";
import { getT } from "@/i18n/server";
import { CityPicker } from "@/components/city-picker";
import { AreaMap } from "@/components/city-art";
import { BadgeChips, FoundingBadge, Languages, MatchBadge, Notice, VerifiedBadge } from "@/components/ui";
import type { TKey } from "@/i18n/dictionaries";
import { formatMinutes } from "./format";

export default async function GoLocalPage({ searchParams }: PageProps<"/go-local">) {
  const user = await requireUser("EXPLORER");
  const { t, lang } = await getT();
  const sp = await searchParams;
  const sameGender = sp.sameGender === "1";
  const foundingOnly = sp.founding === "1";
  const category = isGoLocalCategory(sp.cat) ? sp.cat : undefined;
  const profile = parseProfile(user.profile);

  const ranked = profile ? await rankInsiders(user, { sameGender, foundingOnly, category }) : [];
  const catHref = (c?: string) => {
    const q = new URLSearchParams();
    if (sameGender) q.set("sameGender", "1");
    if (foundingOnly) q.set("founding", "1");
    if (c) q.set("cat", c);
    const qs = q.toString();
    return qs ? `/go-local?${qs}` : "/go-local";
  };

  // Own sponsored card (free tier only): shown only if it fits the user's quiz (top 3 interests) and city.
  let sponsored: (typeof SPONSORED)[number] | null = null;
  if (profile && !hasPass(user)) {
    const top = [...DIMENSIONS].sort((a, b) => profile.interests[b] - profile.interests[a]).slice(0, 3);
    sponsored = top.map((d) => SPONSORED.find((s) => s.city === user.city && s.category === d)).find(Boolean) ?? null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">{t("golocal.title", { city: user.city })}</h1>
          <p className="text-muted">{t("golocal.subtitle")}</p>
        </div>
        <CityPicker current={user.city} />
      </div>

      {!profile && (
        <Notice tone="warn">
          {t("golocal.noProfile")}{" "}
          <Link href="/quiz" className="font-semibold underline">{t("golocal.takeQuiz")}</Link>
        </Notice>
      )}
      {profile && user.verificationLevel < 2 && (
        <Notice tone="info">
          {t("golocal.needL2")}{" "}
          <Link href="/verify?next=/go-local" className="font-semibold underline">{t("common.verifyNow")}</Link>
        </Notice>
      )}

      {profile && (
        <div className="flex flex-wrap items-center gap-2">
          <Link href={catHref()} className={`chip ${!category ? "border-brand! bg-brand-soft font-semibold" : ""}`}>{t("golocal.cats.all")}</Link>
          {GO_LOCAL_CATEGORIES.map((c) => (
            <Link key={c} href={catHref(c)} className={`chip ${category === c ? "border-brand! bg-brand-soft font-semibold" : ""}`}>
              {t(`golocal.cats.${c}`)}
            </Link>
          ))}
          <span className="ml-auto text-xs text-muted">
            {t("golocal.guidedHint")}{" "}
            <Link href="/guided?category=history" className="font-semibold text-brand underline">{t("golocal.guidedLink")}</Link>
          </span>
        </div>
      )}

      {profile && (
        <form className="flex flex-wrap items-center gap-4 text-sm">
          {category && <input type="hidden" name="cat" value={category} />}
          <label className="flex items-center gap-1.5">
            <input type="checkbox" name="sameGender" value="1" defaultChecked={sameGender} disabled={!user.gender} />
            {t("golocal.filters.sameGender")}
          </label>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" name="founding" value="1" defaultChecked={foundingOnly} />
            {t("golocal.filters.founding")}
          </label>
          <button className="btn-ghost py-1.5!">{t("golocal.filters.apply")}</button>
          {!user.gender && <span className="text-xs text-muted">{t("golocal.filters.genderMissing")}</span>}
          <span className="ml-auto text-xs text-muted">{t("golocal.count", { n: ranked.length })}</span>
        </form>
      )}

      {profile && ranked.length > 0 && (
        <section className="space-y-1">
          <AreaMap
            city={user.city}
            counts={ranked.reduce<Record<string, number>>((acc, r) => {
              if (r.insider.neighborhood) acc[r.insider.neighborhood] = (acc[r.insider.neighborhood] ?? 0) + 1;
              return acc;
            }, {})}
            label={(n) => t("golocal.mapCount", { n })}
          />
          <p className="text-xs text-muted">{t("golocal.mapNote")}</p>
        </section>
      )}

      {profile && ranked.length === 0 && <p className="card text-muted">{t("golocal.empty")}</p>}

      <div className="space-y-4">
        {ranked.map((r, i) => {
          const u = r.insider;
          const response = formatMinutes(r.stats.avgResponseMin, lang);
          const shared = r.match.topShared.map((d) => t(`common.cat.${d}` as TKey));
          return (
            <div key={u.id} className="space-y-4">
              <Link href={`/insiders/${u.id}`} className="card flex flex-col gap-4 transition hover:border-brand hover:shadow-md sm:flex-row">
                {/* Match % and rating equally large, side by side (survey: both matter equally) */}
                <div className="flex shrink-0 gap-2 sm:flex-col">
                  <MatchBadge score={r.match.score} />
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full bg-amber-400 text-white">
                    <span className="text-lg font-bold">{r.stats.reviewCount ? `★${r.stats.avgRating.toFixed(1)}` : "★"}</span>
                    <span className="text-[9px] uppercase tracking-wide opacity-90">{r.stats.reviewCount ? t("golocal.ratingLabel") : t("golocal.noRating")}</span>
                  </div>
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-2xl">{u.avatar}</span>
                    <span className="text-lg font-semibold">{u.name}</span>
                    {u.neighborhood && <span className="text-xs text-muted">📍 {u.neighborhood}</span>}
                    <VerifiedBadge level={u.verificationLevel} path={u.verificationPath} at={u.verifiedAt} />
                    {u.foundingInsider && <FoundingBadge short />}
                    {u.freeThisWeekend && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800">🗓 {t("golocal.weekend")}</span>}
                  </div>
                  <p className="text-sm">
                    {shared.length ? t("golocal.shared", { list: shared.join(" · ") }) : t("golocal.different")}
                    {r.explainBadge && (
                      <b className="text-brand-dark"> · {t("golocal.isBadge", { name: u.name, badge: t(`common.badge.${r.explainBadge}`) })}</b>
                    )}
                  </p>
                  <p className="line-clamp-2 text-sm text-muted">{u.bio}</p>
                  <BadgeChips badges={r.stats.badges} />
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    {r.stats.reviewCount > 0 && <span className="text-xs text-muted">({r.stats.reviewCount})</span>}
                    <span className="text-xs text-muted">{t("common.meetings", { n: r.stats.held })}</span>
                    {response && <span className="text-xs text-muted">⏱ {t("golocal.responds", { time: response })}</span>}
                    <Languages value={u.languages} />
                  </div>
                </div>
                <span className="hidden self-center text-sm font-semibold text-brand sm:block">{t("golocal.viewProfile")}</span>
              </Link>
              {i === 0 && sponsored && (
                <div className="card flex items-center gap-4 border-dashed bg-brand-soft/40">
                  <span className="text-4xl">{sponsored.emoji}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <b>{sponsored.name}</b>
                      <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-stone-700">{t("common.badge.sponsored")}</span>
                    </div>
                    <p className="text-sm text-muted">
                      {DIMENSION_EMOJI[sponsored.category]} {t("golocal.sponsored.text", { cat: t(`common.cat.${sponsored.category}` as TKey) })}
                    </p>
                  </div>
                  <Link href="/pass" className="btn-ghost py-1.5!">{t("golocal.sponsored.cta")}</Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
