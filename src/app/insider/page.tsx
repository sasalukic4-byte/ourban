import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { leaderboard, statsForOne } from "@/lib/queries";
import { levelProgress } from "@/lib/rules";
import { DEFAULT_AVAILABILITY, parseAvailability } from "@/lib/availability";
import { getT } from "@/i18n/server";
import { formatDateTime } from "@/i18n/format";
import { BadgeChips, FoundingBadge, LevelBadge, Notice } from "@/components/ui";
import { AvailabilityForm } from "./availability-form";
import { ExchangeCard, hostedGuests } from "./rewards";

function now() {
  return new Date();
}

export default async function InsiderDashboard() {
  const user = await requireUser("INSIDER");
  const { t, lang } = await getT();
  const [stats, pendingCount, upcoming, board, hosted] = await Promise.all([
    statsForOne(user.id, user.city),
    db.meetup.count({ where: { insiderId: user.id, status: "PENDING" } }),
    db.meetup.findMany({
      where: { insiderId: user.id, status: { in: ["CONFIRMED", "PROPOSED"] }, OR: [{ endsAt: { gte: now() } }, { endsAt: null }] },
      include: { explorer: { select: { name: true, avatar: true, country: true } }, place: { select: { name: true } } },
      orderBy: { startsAt: "asc" },
      take: 5,
    }),
    leaderboard(user.city, undefined, 50),
    hostedGuests(user.id),
  ]);
  const lp = levelProgress(user.lifetimePoints);
  const rank = board.find((r) => r.user.id === user.id)?.rank ?? null;
  const avail = parseAvailability(user.availability) ?? DEFAULT_AVAILABILITY;
  const resp = stats.avgResponseMin;
  const respText = resp === null ? "–" : resp < 60 ? t("insider.dash.minutes", { n: resp }) : t("insider.dash.hours", { n: Math.round((resp / 60) * 10) / 10 });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-5xl">{user.avatar}</span>
        <div className="flex-1">
          <h1 className="h1">{t("insider.dash.title", { name: user.name })}</h1>
          <p className="text-muted">{t("insider.dash.subtitle", { city: user.neighborhood ? `${user.neighborhood}, ${user.city}` : user.city })}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            <LevelBadge level={user.verificationLevel} />
            {user.foundingInsider && <FoundingBadge />}
          </div>
        </div>
      </div>

      {user.verificationLevel < 2 && (
        <Notice tone="warn">
          {t("insider.dash.hiddenBanner")}{" "}
          <Link href="/verify?next=/insider" className="font-semibold underline">{t("insider.dash.hiddenCta")}</Link>
        </Notice>
      )}
      {!user.profile && (
        <Notice tone="info">
          {t("insider.dash.quizBanner")}{" "}
          <Link href="/quiz" className="font-semibold underline">{t("insider.dash.quizCta")}</Link>
        </Notice>
      )}

      {/* People and language first; reciprocity is the bonus (concept: 70% motivated by meeting people). */}
      <section className="card space-y-1">
        <h2 className="h2">🌍 {t("insider.dash.mission")}</h2>
        <p className="text-sm">{t("insider.dash.missionHint")}</p>
        <p className="text-xs text-muted">⚖️ {t("insider.dash.legal")}</p>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/meetups" className={`card transition hover:shadow-md ${pendingCount > 0 ? "border-brand bg-brand-soft" : ""}`}>
          <div className="text-3xl font-bold">{pendingCount}</div>
          <div className="text-sm">{pendingCount > 0 ? t("insider.dash.pending", { n: pendingCount }) : t("insider.dash.noPending")}</div>
          <div className="mt-2 text-xs text-brand underline">{t("insider.dash.openMeetups")} →</div>
        </Link>
        <div className="space-y-4 md:col-span-2">
        <ExchangeCard hosted={hosted} t={t} compact />
        <div className="card">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">{t("insider.dash.levelTitle")}</span>
            <span className="text-xs text-muted">{t("insider.dash.pointsBalance", { n: user.points })}</span>
          </div>
          <div className="text-2xl font-bold text-brand">{t(`insider.levels.${lp.level.id}`)}</div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200">
            <div className="h-full bg-brand" style={{ width: `${lp.pct}%` }} />
          </div>
          <p className="mt-1 text-sm">
            {lp.next ? t("insider.dash.toNext", { n: lp.meetupsToNext, level: t(`insider.levels.${lp.next.id}`) }) : t("insider.dash.maxLevel")}
          </p>
          <p className="mt-1 text-xs text-muted">
            {t(`insider.levels.reward.${lp.level.id}`)}
            {lp.level.discount > 0 && <> · {t("insider.dash.discount", { n: lp.level.discount })}</>}
          </p>
          <p className="mt-1 text-xs text-muted">{t("insider.dash.neverDrop")}</p>
        </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card space-y-3">
          <h2 className="h2">{t("insider.dash.statsTitle")}</h2>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-2xl font-bold">{stats.held}</div>
              <div className="text-xs text-muted">{t("insider.dash.held")}</div>
            </div>
            <div>
              <div className="text-2xl font-bold">{respText}</div>
              <div className="text-xs text-muted">{t("insider.dash.responseTime")}</div>
            </div>
            <div>
              <div className="text-2xl font-bold">{stats.reliability === null ? "–" : `${Math.round(stats.reliability * 100)}%`}</div>
              <div className="text-xs text-muted">{t("insider.dash.reliability")}</div>
            </div>
          </div>
          <div>
            <div className="label">{t("insider.dash.badgesTitle")}</div>
            {stats.badges.length > 0 ? <BadgeChips badges={stats.badges} /> : <p className="text-xs text-muted">{t("insider.dash.noBadges")}</p>}
          </div>
          <p className="text-sm">
            {rank ? t("insider.dash.rank", { n: rank }) : t("insider.dash.noRank")}{" "}
            <Link href="/leaderboard" className="text-brand underline">{t("insider.dash.leaderboardLink")}</Link>
          </p>
        </div>

        <div className="card space-y-2">
          <h2 className="h2">{t("insider.dash.upcoming")}</h2>
          {upcoming.length === 0 && <p className="text-sm text-muted">{t("insider.dash.noUpcoming")}</p>}
          {upcoming.map((m) => (
            <Link key={m.id} href={`/meetups/${m.id}`} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-brand">
              <span className="text-2xl">{m.explorer.avatar}</span>
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-semibold">{m.explorer.name}{m.explorer.country ? ` · ${m.explorer.country}` : ""}</div>
                <div className="text-xs text-muted">
                  {m.startsAt ? formatDateTime(m.startsAt, lang) : "–"}
                  {m.place ? ` · ${m.place.name}` : ""}
                </div>
              </div>
            </Link>
          ))}
          <div className="border-t border-line pt-3">
            <div className="label">{t("insider.dash.quick")}</div>
            <div className="flex flex-wrap gap-2">
              <Link href="/spots#add" className="btn-ghost py-1.5!">{t("insider.dash.addSpot")}</Link>
              <Link href="/insider/questionnaires" className="btn-ghost py-1.5!">{t("insider.dash.fillQuestionnaire")}</Link>
              <Link href="/insider/points" className="btn-ghost py-1.5!">{t("insider.dash.viewPoints")}</Link>
              <Link href="/insider/certificate" className="btn-ghost py-1.5!">{t("insider.dash.certificate")}</Link>
            </div>
          </div>
        </div>
      </div>

      <AvailabilityForm value={avail} />
    </div>
  );
}
