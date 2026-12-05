import Link from "next/link";
import { ViewTransition } from "react";
import { requireUser } from "@/lib/auth";
import { CLUB_STYLE, parseProfile, travelProfile } from "@/lib/matching";
import { rankInsiders } from "@/lib/golocal";
import { catalog } from "@/lib/guided";
import { EVENTS, FREE_EVENTS, SPONSORED, hasPass } from "@/lib/pass";
import { getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import { CityPicker } from "@/components/city-picker";
import { Avatar } from "@/components/avatar";
import { ForYouBadge, LevelBadge, MatchBadge, Notice } from "@/components/ui";
import { TourPhoto, firstPhoto } from "@/components/tour-photo";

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
    <div className="space-y-12">
      <header className="appear flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="h1">{t("explore.hello", { name: user.name })}</h1>
          <p className="text-muted">
            {user.tripStart && user.tripEnd
              ? t("explore.trip", { city: user.city, from: formatDate(user.tripStart, lang), to: formatDate(user.tripEnd, lang) })
              : t("explore.noTrip", { city: user.city })}
          </p>
        </div>
        <CityPicker current={user.city} />
      </header>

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
        <Link href="/wrapped" className="appear flex items-center gap-4 rounded-lg bg-brand p-6 text-on-brand transition-opacity hover:opacity-95">
          <span className="text-4xl">{CLUB_STYLE[tp.club].emoji}</span>
          <span className="flex-1">
            <span className="block text-xs opacity-80">{t("explore.yourClub")}</span>
            <span className="text-xl font-bold">
              {t(`wrapped.club.${tp.club}.name`)} · {t(`wrapped.role.${tp.role}`)}
            </span>
          </span>
          <span className="text-sm underline">{t("explore.seeWrapped")} →</span>
        </Link>
      )}

      <section className="appear space-y-6">
        <h2 className="h2">{t("explore.chooseMode")}</h2>
        <div className="grid gap-12 md:grid-cols-2 [&>*]:min-w-0">
          <div className="space-y-3">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h3 className="h2">{t("explore.goLocalTitle")}</h3>
                <p className="text-sm text-muted">{t("explore.goLocalSub")}</p>
              </div>
              <Link href="/go-local" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand">{t("explore.seeAll")}</Link>
            </div>
            {insiders.length === 0 && <p className="text-sm text-muted">{t("explore.noInsiders")}</p>}
            <div className="space-y-2">
              {insiders.slice(0, 3).map((r) => (
                <Link key={r.insider.id} href={`/insiders/${r.insider.id}`} className="card flex items-center gap-4 p-4 hover:bg-brand-tint">
                  {/* Same name as in the Go Local list and on the profile: the photo morphs into the profile header. */}
                  <ViewTransition name={`avatar-${r.insider.id}`} share="morph" default="none">
                    <Avatar src={r.insider.avatar} name={r.insider.name} size={48} />
                  </ViewTransition>
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="block font-display font-semibold">{r.insider.name}</span>
                    <LevelBadge level={r.insider.verificationLevel} />
                    <span className="block truncate text-sm text-muted">{r.match.topShared.map((d) => t(`common.cat.${d}`)).join(" · ")}</span>
                  </span>
                  <MatchBadge score={r.match.score} />
                </Link>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h3 className="h2">{t("explore.guidedTitle")}</h3>
                <p className="text-sm text-muted">{t("explore.guidedSub")}</p>
              </div>
              <Link href="/guided" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand">{t("explore.seeAll")}</Link>
            </div>
            {tours.length === 0 && <p className="text-sm text-muted">{t("explore.noTours")}</p>}
            <div className="space-y-2">
              {tours.slice(0, 3).map((tour) => (
                <Link key={tour.id} href={`/guided/${tour.id}`} className="card flex items-center gap-4 p-4 hover:bg-brand-tint">
                  <TourPhoto src={firstPhoto(tour.photos)} alt={tour.title} className="h-12 w-12" sizes="48px" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display font-semibold">{tour.title}</span>
                    <span className="block text-sm text-muted">
                      {tour.agency.name} · {t("common.from")} <span className="tabular">{tour.price} €</span>
                      {t("common.perPerson")}
                    </span>
                  </span>
                  <ForYouBadge pct={tour.match} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="appear grid gap-12 border-t border-line pt-8 md:grid-cols-3 [&>*]:min-w-0">
        <section className="space-y-3 md:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="h2">{t("explore.eventsTitle")}</h2>
            {pass && <span className="text-xs text-muted">{t("explore.eventsPersonal")}</span>}
          </div>
          <ul className="divide-y divide-line">
            {events.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-3 text-sm">
                <span className="tabular w-12 font-mono text-muted">{e.time}</span>
                <span className="flex-1">{e.title[lang]}</span>
                {pass && profile && profile.interests[e.category] >= 2 && <span className="chip">★ {t(`common.cat.${e.category}`)}</span>}
              </li>
            ))}
          </ul>
          {!pass && cityEvents.length > events.length && (
            <Link href="/pass" className="inline-flex min-h-11 items-center text-sm text-brand underline">
              {t("explore.eventsMore", { n: cityEvents.length - events.length })}
            </Link>
          )}
        </section>

        <aside className="space-y-8">
          {sponsored && (
            <div className="space-y-1">
              <span className="text-xs font-semibold text-muted">{t("common.badge.sponsored")}</span>
              <b className="block">{sponsored.name}</b>
              <p className="text-xs text-muted">{t("explore.sponsoredWhy", { cat: t(`common.cat.${sponsored.category}`) })}</p>
            </div>
          )}
          {pass ? (
            <p className="text-sm text-ink">{t("explore.passActive", { date: formatDate(user.passUntil!, lang) })}</p>
          ) : (
            <div className="space-y-3">
              <h3 className="h3">{t("explore.passTitle")}</h3>
              <p className="text-sm text-muted">{t("explore.passText")}</p>
              <Link href="/pass" className="btn-primary">{t("explore.passCta")}</Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
