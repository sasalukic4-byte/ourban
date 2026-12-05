import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isBlockedBetween, publicUserFields, statsForOne } from "@/lib/queries";
import { DIMENSIONS, DIMENSION_EMOJI, match, parseProfile, sharedLanguages } from "@/lib/matching";
import { parseAvailability } from "@/lib/availability";
import { avgReview, isSuspended, reviewsPublished } from "@/lib/rules";
import { FREE_REQUESTS_PER_TRIP, hasPass } from "@/lib/pass";
import { getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import { BadgeChips, CategoryChip, FoundingBadge, Languages, MatchBadge, Notice, Stars, VerifiedBadge } from "@/components/ui";
import { trustFields, vouchInfo } from "@/lib/golocal";
import { vouchFor } from "@/app/actions/vouch";
import { acceptConduct } from "@/app/actions/profile";
import { blockUser } from "@/app/actions/safety";
import { ReportForm } from "@/app/meetups/_components/report-form";
import type { TKey } from "@/i18n/dictionaries";
import { requestGate } from "@/app/go-local/gating";
import { formatMinutes } from "@/app/go-local/format";
import { RequestForm } from "./request-form";
import { maxGroupFor } from "@/lib/golocal";

function isoDay(d: Date) {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}
function todayIso() {
  return isoDay(new Date());
}

export default async function InsiderProfilePage({ params }: PageProps<"/insiders/[id]">) {
  const { id } = await params;
  const viewer = await requireUser();
  const { t, lang } = await getT();

  const insider = await db.user.findUnique({ where: { id }, select: { ...publicUserFields, ...trustFields } });
  if (!insider || insider.role !== "INSIDER") notFound();
  if (viewer.id !== insider.id) {
    if (await isBlockedBetween(viewer.id, insider.id)) notFound();
    // Without level 2 an Insider is not shown to Explorers at all.
    if (viewer.role === "EXPLORER" && (insider.verificationLevel < 2 || isSuspended(insider))) notFound();
  }

  const [stats, spots, reviews, vouches] = await Promise.all([
    statsForOne(insider.id, insider.city),
    db.hiddenSpot.findMany({ where: { authorId: insider.id, status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 6 }),
    db.review.findMany({
      where: { targetId: insider.id },
      orderBy: { createdAt: "desc" },
      include: {
        author: { select: { name: true, avatar: true, country: true } },
        meetup: { select: { endsAt: true, _count: { select: { reviews: true } } } },
      },
    }),
    vouchInfo(viewer, id),
  ]);
  const published = reviews.filter((r) => reviewsPublished(r.meetup._count.reviews, r.meetup.endsAt)).slice(0, 10);

  const theirProfile = parseProfile(insider.profile);
  const myProfile = viewer.role === "EXPLORER" ? parseProfile(viewer.profile) : null;
  const m = myProfile && theirProfile ? match(myProfile, theirProfile) : null;
  const availability = parseAvailability(insider.availability);
  const response = formatMinutes(stats.avgResponseMin, lang);
  const path = `/insiders/${insider.id}`;

  const gate = viewer.role === "EXPLORER" ? await requestGate(viewer, { ...insider }) : null;
  const langs = viewer.role === "EXPLORER" ? sharedLanguages(viewer.languages, insider.languages) : [];
  const today = todayIso();
  const minDate = viewer.tripStart && isoDay(viewer.tripStart) > today ? isoDay(viewer.tripStart) : today;
  const maxDate = viewer.tripEnd ? isoDay(viewer.tripEnd) : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-3">
        {viewer.role === "EXPLORER" && <Link href="/go-local" className="text-sm text-muted underline">{t("common.back")}</Link>}
        <div className="card space-y-3">
          <div className="flex items-start gap-4">
            <span className="text-6xl">{insider.avatar}</span>
            <div className="min-w-0 flex-1 space-y-1">
              <h1 className="h1">{insider.name}</h1>
              <div className="flex flex-wrap items-center gap-2">
                <VerifiedBadge level={insider.verificationLevel} path={insider.verificationPath} at={insider.verifiedAt} />
                {insider.foundingInsider && <FoundingBadge />}
                {insider.freeThisWeekend && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800">🗓 {t("golocal.weekend")}</span>}
              </div>
              <div className="text-sm text-muted">
                📍 {insider.city}
                {insider.neighborhood ? ` · ${t("golocal.profile.area", { area: insider.neighborhood })}` : ""}
              </div>
              <Languages value={insider.languages} />
            </div>
            {m && <MatchBadge score={m.score} size="lg" />}
          </div>
          <p>{insider.bio}</p>
          <BadgeChips badges={stats.badges} />
          {insider.videoIntroUrl && (
            <a href={insider.videoIntroUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-block text-sm font-semibold text-brand underline">
              {t("golocal.profile.video")}
            </a>
          )}
          {!insider.acceptsNewExplorers && <p className="text-xs text-muted">{t("golocal.profile.notAccepting")}</p>}
          <p className="rounded-xl bg-cream p-3 text-xs text-muted">🏠 {t("golocal.profile.hostNote")}</p>
        </div>

        {/* Trust before the first reviews: vouches are shown only while there are no published reviews */}
        {published.length === 0 && (vouches.count > 0 || vouches.canVouch || vouches.already) && (
          <div className="card space-y-2">
            <h2 className="h2">🤝 {t("golocal.profile.vouchTitle")}</h2>
            {vouches.count > 0 && (
              <p className="text-sm">{t("golocal.profile.vouchList", { list: vouches.names.slice(0, 3).join(", "), n: vouches.count })}</p>
            )}
            <p className="text-xs text-muted">{t("golocal.profile.vouchHint")} {t("golocal.profile.vouchRules")}</p>
            {vouches.already && <p className="text-sm text-ok">{t("golocal.profile.vouchDone")}</p>}
            {vouches.canVouch && (
              <form action={vouchFor}>
                <input type="hidden" name="targetId" value={insider.id} />
                <button className="btn-ghost">{t("golocal.profile.vouchButton")}</button>
              </form>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="card p-3!">
            <div className="text-2xl font-bold">{stats.held}</div>
            <div className="text-xs text-muted">{t("golocal.profile.held")}</div>
          </div>
          <div className="card p-3!">
            <div className="text-2xl font-bold">{response ?? t("golocal.profile.none")}</div>
            <div className="text-xs text-muted">{t("golocal.profile.response")}</div>
          </div>
          <div className="card p-3!">
            <div className="text-2xl font-bold">{stats.reliability === null ? t("golocal.profile.none") : `${Math.round(stats.reliability * 100)}%`}</div>
            <div className="text-xs text-muted">{t("golocal.profile.reliability")}</div>
          </div>
        </div>

        {theirProfile && (
          <div className="card space-y-3">
            <h2 className="h2">{t("golocal.profile.interests")}</h2>
            {m && m.topShared.length > 0 && (
              <p className="text-sm text-ok">{t("golocal.shared", { list: m.topShared.map((d) => t(`common.cat.${d}` as TKey)).join(" · ") })}</p>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              {DIMENSIONS.filter((d) => theirProfile.interests[d] > 0)
                .sort((a, b) => theirProfile.interests[b] - theirProfile.interests[a])
                .map((d) => (
                  <div key={d} className="flex items-center gap-2 text-sm">
                    <span className="w-36 truncate">
                      {DIMENSION_EMOJI[d]} {t(`common.cat.${d}`)}
                    </span>
                    <div className="h-2 flex-1 rounded-full bg-stone-100">
                      <div className="h-2 rounded-full bg-brand" style={{ width: `${(theirProfile.interests[d] / 3) * 100}%` }} />
                    </div>
                  </div>
                ))}
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {theirProfile.styles.map((s) => (
                <span key={s} className="chip">{t(`common.style.${s}`)}</span>
              ))}
            </div>
          </div>
        )}

        {availability && (
          <div className="card space-y-1 text-sm">
            <h2 className="h2">{t("golocal.profile.availability")}</h2>
            <p>
              {availability.days.map((d) => t(`golocal.profile.days.${d}` as TKey)).join(", ")} ·{" "}
              {availability.times.map((x) => t(`golocal.profile.times.${x}`)).join(", ")}
            </p>
            <p className="text-muted">{t("golocal.profile.maxPerWeek", { n: availability.maxPerWeek })}</p>
          </div>
        )}

        <div className="card space-y-3">
          <h2 className="h2">{t("golocal.profile.spots")}</h2>
          {spots.length === 0 && <p className="text-sm text-muted">{t("golocal.profile.noSpots")}</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {spots.map((s) => (
              <div key={s.id} className="rounded-xl border border-line p-3">
                <div className="font-medium">
                  {s.photo} {s.title}
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                  <CategoryChip category={s.category} /> {s.area}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="h2">{t("golocal.profile.reviews")}</h2>
            <Stars avg={stats.avgRating} count={stats.reviewCount} />
          </div>
          {published.length === 0 && <p className="text-sm text-muted">{t("golocal.profile.noReviews")}</p>}
          {published.map((r) => (
            <div key={r.id} className="border-t border-line pt-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span>{r.author.avatar}</span>
                <b>{r.author.name}</b>
                {r.author.country && <span className="text-xs text-muted">{r.author.country}</span>}
                <span className="ml-auto">
                  <span className="text-amber-500">★</span> {avgReview(r).toFixed(1)}
                </span>
                <span className="text-xs text-muted">{formatDate(r.createdAt, lang)}</span>
              </div>
              {r.comment && <p className="mt-1 text-muted">{r.comment}</p>}
            </div>
          ))}
        </div>

        {viewer.id !== insider.id && (
          <div className="flex flex-wrap items-start gap-6">
            <ReportForm targetId={insider.id} />
            <form action={blockUser}>
              <input type="hidden" name="targetId" value={insider.id} />
              <button className="cursor-pointer text-sm text-muted hover:text-red-700" title={t("meetups.block.confirm")}>
                ⛔ {t("meetups.block.button")}
              </button>
            </form>
          </div>
        )}
      </div>

      {viewer.role === "EXPLORER" && gate && (
        <aside className="lg:col-span-2">
          <div className="card sticky top-20 space-y-4">
            <h2 className="h2">{t("golocal.request.title")}</h2>
            {gate.ok ? (
              <RequestForm
                insiderId={insider.id}
                languages={langs}
                minDate={minDate}
                maxDate={maxDate && maxDate >= minDate ? maxDate : undefined}
                availableDays={availability?.days ?? null}
                defaultTopic={m?.topShared[0] ?? DIMENSIONS.find((d) => (theirProfile?.interests[d] ?? 0) === 3) ?? "food"}
                defaultStyle={theirProfile?.styles.find((s) => myProfile?.styles.includes(s)) ?? theirProfile?.styles[0] ?? "walk"}
                maxGroup={maxGroupFor(viewer)}
              />
            ) : gate.reason === "conduct" ? (
              <form action={acceptConduct} className="space-y-3 text-sm">
                <input type="hidden" name="next" value={path} />
                <b>{t("golocal.gate.conductTitle")}</b>
                <p className="text-muted">{t("golocal.gate.conductIntro")}</p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>{t("golocal.gate.conduct1")}</li>
                  <li>{t("golocal.gate.conduct2")}</li>
                  <li>{t("golocal.gate.conduct3")}</li>
                  <li>{t("golocal.gate.conduct4")}</li>
                </ul>
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="accept" required /> {t("golocal.gate.conductAccept")}
                </label>
                <button className="btn-primary w-full">{t("golocal.gate.conductSubmit")}</button>
              </form>
            ) : (
              <Notice tone={gate.reason === "freeLimit" || gate.reason === "level" || gate.reason === "noProfile" ? "warn" : "info"}>
                <p>{t(`golocal.gate.${gate.reason}`)}</p>
                {gate.reason === "level" && (
                  <Link href={`/verify?next=${encodeURIComponent(path)}`} className="btn-primary mt-3">{t("golocal.gate.levelCta")}</Link>
                )}
                {gate.reason === "freeLimit" && <Link href="/pass" className="btn-primary mt-3">{t("golocal.gate.freeLimitCta")}</Link>}
                {gate.reason === "openRequest" && gate.meetupId && (
                  <Link href={`/meetups/${gate.meetupId}`} className="btn-ghost mt-3">{t("golocal.gate.openRequestCta")}</Link>
                )}
                {gate.reason === "noProfile" && <Link href="/quiz" className="btn-primary mt-3">{t("golocal.takeQuiz")}</Link>}
                {gate.reason === "docOnly" && (
                  <Link href={`/verify?next=${encodeURIComponent(path)}`} className="btn-primary mt-3">{t("golocal.gate.docOnlyCta")}</Link>
                )}
              </Notice>
            )}
            <p className="text-xs text-muted">
              {hasPass(viewer) ? t("golocal.request.passNote") : t("golocal.request.freeNote", { n: FREE_REQUESTS_PER_TRIP })}
            </p>
            <p className="text-xs text-muted">🛡️ {t("golocal.request.publicNote")}</p>
            <p className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm font-semibold text-green-900">🤝 {t("golocal.request.guarantee")}</p>
          </div>
        </aside>
      )}
    </div>
  );
}
