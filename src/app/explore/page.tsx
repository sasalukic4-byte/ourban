import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { CLUB_STYLE, parseProfile, travelProfile } from "@/lib/matching";
import { rankInsiders } from "@/lib/golocal";
import { catalog } from "@/lib/guided";
import { EVENTS, FREE_EVENTS, SPONSORED, hasPass } from "@/lib/pass";
import { getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import { CityPicker } from "@/components/city-picker";
import { ForYouBadge, MatchBadge, Notice, VerifiedBadge } from "@/components/ui";

export default async function ExplorePage() {
  const user = await requireUser("EXPLORER");
  const { t, lang } = await getT();
  const profile = parseProfile(user.profile);
  const pass = hasPass(user);

  const [insiders, tours] = await Promise.all([
    profile ? rankInsiders(user) : Promise.resolve([]),
    catalog(user.city, user.profile, { sort: "recommended" }),
  ]);
  const tp = profile ? travelProfile(profile) : null;

  const cityEvents = EVENTS.filter((e) => e.city === user.city);
  const events = pass && profile ? [...cityEvents].sort((a, b) => profile.interests[b.category] - profile.interests[a.category]) : cityEvents.slice(0, FREE_EVENTS);
  const sponsored = !pass && profile ? SPONSORED.find((s) => s.city === user.city && profile.interests[s.category] >= 2) : undefined;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">{t("explore.hello", { name: user.name })}</h1>
          <p className="text-muted">
            📍{" "}
            {user.tripStart && user.tripEnd
              ? t("explore.trip", { city: user.city, from: formatDate(user.tripStart, lang), to: formatDate(user.tripEnd, lang) })
              : t("explore.noTrip", { city: user.city })}
          </p>
        </div>
        <CityPicker current={user.city} />
      </div>

      {!profile && (
        <Notice tone="warn">
          {t("explore.quizBanner")} <Link href="/quiz" className="font-semibold underline">{t("explore.quizCta")} →</Link>
        </Notice>
      )}
      {profile && user.verificationLevel < 2 && (
        <Notice tone="info">
          {t("explore.verifyBanner")} <Link href="/verify?next=/go-local" className="font-semibold underline">{t("common.verifyNow")} →</Link>
        </Notice>
      )}

      {tp && (
        <Link href="/wrapped" className="flex items-center gap-4 rounded-2xl p-4 text-white shadow transition hover:opacity-95" style={{ background: CLUB_STYLE[tp.club].bg }}>
          <span className="text-4xl">{CLUB_STYLE[tp.club].emoji}</span>
          <span className="flex-1">
            <span className="block text-xs uppercase opacity-80">{t("explore.yourClub")}</span>
            <span className="text-xl font-bold">
              {t(`wrapped.club.${tp.club}.name`)} · {t(`wrapped.role.${tp.role}`)}
            </span>
          </span>
          <span className="text-sm underline">{t("explore.seeWrapped")} →</span>
        </Link>
      )}

      <section className="space-y-3">
        <h2 className="h2">{t("explore.chooseMode")}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card space-y-3 border-brand/40">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">🧭 {t("explore.goLocalTitle")}</h3>
                <p className="text-sm text-muted">{t("explore.goLocalSub")}</p>
              </div>
              <Link href="/go-local" className="text-sm font-semibold text-brand">{t("explore.seeAll")}</Link>
            </div>
            {insiders.length === 0 && <p className="text-sm text-muted">{t("explore.noInsiders")}</p>}
            {insiders.slice(0, 3).map((r) => (
              <Link key={r.insider.id} href={`/insiders/${r.insider.id}`} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-brand">
                <span className="text-3xl">{r.insider.avatar}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{r.insider.name}</span>
                  <VerifiedBadge level={r.insider.verificationLevel} path={r.insider.verificationPath} at={r.insider.verifiedAt} />
                  <span className="block truncate text-xs text-muted">{r.match.topShared.map((d) => t(`common.cat.${d}`)).join(" · ")}</span>
                </span>
                <MatchBadge score={r.match.score} />
              </Link>
            ))}
          </div>
          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">🎫 {t("explore.guidedTitle")}</h3>
                <p className="text-sm text-muted">{t("explore.guidedSub")}</p>
              </div>
              <Link href="/guided" className="text-sm font-semibold text-brand">{t("explore.seeAll")}</Link>
            </div>
            {tours.length === 0 && <p className="text-sm text-muted">{t("explore.noTours")}</p>}
            {tours.slice(0, 3).map((tour) => (
              <Link key={tour.id} href={`/guided/${tour.id}`} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-brand">
                <span className="text-3xl">{tour.photos.split(",")[0] || "🎫"}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{tour.title}</span>
                  <span className="block text-xs text-muted">
                    {tour.agency.name} · {t("common.from")} {tour.price} €{t("common.perPerson")}
                  </span>
                </span>
                <ForYouBadge pct={tour.match} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="card space-y-3 md:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="h2">{t("explore.eventsTitle")}</h2>
            <span className="text-xs text-muted">{pass ? t("explore.eventsPersonal") : t("explore.eventsBasic")}</span>
          </div>
          <ul className="divide-y divide-line">
            {events.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="text-2xl">{e.emoji}</span>
                <span className="w-12 font-mono text-muted">{e.time}</span>
                <span className="flex-1">{e.title[lang]}</span>
                {pass && profile && profile.interests[e.category] >= 2 && <span className="chip">★ {t(`common.cat.${e.category}`)}</span>}
              </li>
            ))}
          </ul>
          {!pass && cityEvents.length > events.length && (
            <Link href="/pass" className="text-sm text-brand underline">{t("explore.eventsMore", { n: cityEvents.length - events.length })}</Link>
          )}
        </section>

        <aside className="space-y-4">
          {sponsored && (
            <div className="card space-y-2 border-dashed">
              <span className="text-[10px] font-semibold tracking-wide text-muted uppercase">{t("common.badge.sponsored")}</span>
              <div className="flex items-center gap-2">
                <span className="text-3xl">{sponsored.emoji}</span>
                <b>{sponsored.name}</b>
              </div>
              <p className="text-xs text-muted">{t("explore.sponsoredWhy", { cat: t(`common.cat.${sponsored.category}`) })}</p>
            </div>
          )}
          {pass ? (
            <div className="card bg-amber-50 text-sm">⭐ {t("explore.passActive", { date: formatDate(user.passUntil!, lang) })}</div>
          ) : (
            <div className="card space-y-2 bg-brand-soft">
              <h3 className="font-bold">⭐ {t("explore.passTitle")}</h3>
              <p className="text-sm">{t("explore.passText")}</p>
              <Link href="/pass" className="btn-primary">{t("explore.passCta")}</Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
