import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getMeetupForUser, statsFor } from "@/lib/queries";
import { avgReview, chatFilterActive, endCheckState, isLateCancel, phoneVisible, reviewsPublished } from "@/lib/rules";
import { getT } from "@/i18n/server";
import { formatDate, formatDateTime, formatTime } from "@/i18n/format";
import { CategoryChip, Languages, MatchBadge, MeetupStatusBadge, Notice, StatusIcon, VerifiedBadge } from "@/components/ui";
import { trustInfo } from "@/lib/golocal";
import { chatLocked, chatLocksAt } from "@/lib/chat";
import { hasPass } from "@/lib/pass";
import { SchematicMap } from "@/components/schematic-map";
import { AutoRefresh } from "@/components/auto-refresh";
import { answerEndCheck, cancelMeetup, checkIn, confirmMeetup, declineMeetup, extendMeetup, markNoShow, toggleKeepChat } from "@/app/actions/meetups";
import { blockUser, triggerSos } from "@/app/actions/safety";
import { ReportForm } from "../_components/report-form";
import { ChatForm, ProposeForm, ReviewForm } from "./forms";
import { Avatar } from "@/components/avatar";
import type { TKey } from "@/i18n/dictionaries";
import { FormMessage, FormOk } from "@/components/form-message";

const MIN = 60_000;
function nowMs() {
  return Date.now();
}
function isoDay(d: Date) {
  return new Date(d.getTime() - d.getTimezoneOffset() * MIN).toISOString().slice(0, 10);
}

const CRITERIA = ["punctuality", "communication", "safety", "profileMatch"] as const;

export default async function MeetupPage({ params, searchParams }: PageProps<"/meetups/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser("EXPLORER", "INSIDER");
  const { t, lang } = await getT();
  const m = await getMeetupForUser(user, id);
  if (!m) notFound();

  const now = nowMs();
  const nowDate = new Date(now);
  const isExplorer = m.explorerId === user.id;
  const other = isExplorer ? m.insider : m.explorer;
  const mineIn = isExplorer ? m.explorerCheckIn : m.insiderCheckIn;
  const theirsIn = isExplorer ? m.insiderCheckIn : m.explorerCheckIn;
  const bothIn = !!m.explorerCheckIn && !!m.insiderCheckIn;
  const start = m.startsAt?.getTime() ?? 0;
  const end = m.endsAt?.getTime() ?? 0;
  const confirmed = m.status === "CONFIRMED";

  const myReview = m.reviews.find((r) => r.authorId === user.id);
  const otherReview = m.reviews.find((r) => r.authorId !== user.id);
  const published = reviewsPublished(m.reviews.length, m.endsAt, nowDate);
  const canReview = ["CONFIRMED", "COMPLETED"].includes(m.status) && !!m.endsAt && (bothIn || now >= end) && !myReview;

  const [places, helpIncident, trustMap, otherStats] = await Promise.all([
    !isExplorer && ["PENDING", "PROPOSED"].includes(m.status) ? db.publicPlace.findMany({ where: { city: m.insider.city } }) : Promise.resolve([]),
    db.safetyIncident.findFirst({ where: { meetupId: m.id, userId: user.id, kind: "END_CHECK_HELP" } }),
    trustInfo([other.id]),
    statsFor([other.id]),
  ]);
  const otherTrust = trustMap.get(other.id);
  const stats = otherStats.get(other.id);

  const stepIdx =
    m.status === "PENDING" ? 0 : m.status === "PROPOSED" ? 1 : m.status === "CONFIRMED" ? (mineIn || theirsIn ? 3 : 2) : m.status === "COMPLETED" ? 4 : -1;
  const steps = ["request", "proposal", "deal", "meet", "review"] as const;

  const checkInWindow = confirmed && now >= start - 30 * MIN && now <= end + 6 * 60 * MIN;
  const sosVisible = confirmed && now >= start - 60 * MIN && now <= end + 6 * 60 * MIN;
  const canExtend = confirmed && (mineIn || theirsIn) && !m.endCheckOkAt && now <= end + 60 * MIN;
  const endCheck = isExplorer ? endCheckState(m, nowDate) : "none";
  const canNoShow = confirmed && now >= start + 30 * MIN && !!mineIn && !theirsIn;
  const canCancel = ["PENDING", "PROPOSED", "CONFIRMED"].includes(m.status) && !m.explorerCheckIn && !m.insiderCheckIn;
  const lateCancel = confirmed && isLateCancel(m.startsAt, nowDate);
  const showPhone = phoneVisible(m, nowDate);
  const locksAt = chatLocksAt(m);
  const locked = chatLocked(m, nowDate);
  const chatOpen = !["DECLINED", "CANCELLED", "NO_SHOW"].includes(m.status) && !locked;
  const myKeep = isExplorer ? m.keepChatExplorer : m.keepChatInsider;
  const theirKeep = isExplorer ? m.keepChatInsider : m.keepChatExplorer;
  const showUpsell = isExplorer && confirmed && !!m.place?.safeSpot && !hasPass(user);
  const live = ["PENDING", "PROPOSED", "CONFIRMED"].includes(m.status);

  const placeCard = m.place && (
    <div className="space-y-2">
      <SchematicMap
        city={m.place.city}
        points={[{ id: m.place.id, lat: m.place.lat, lng: m.place.lng, label: m.place.name, emoji: m.place.safeSpot ? "🛡️" : "📍", highlight: m.place.safeSpot }]}
        height={160}
      />
      <p className="text-sm">
        <b>{m.place.name}</b>, {m.place.area}
        {m.place.safeSpot && (
          <span className="ml-2 inline-flex items-center gap-1 rounded-pill bg-verified px-2.5 py-1 text-xs leading-4 font-semibold text-white">
            <StatusIcon name="shield" size={13} />
            {t("meetups.deal.safeSpot")}
          </span>
        )}
      </p>
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-5">
      {live && <AutoRefresh />}
      <div className="space-y-8 lg:col-span-3">
        <Link href="/meetups" className="text-sm text-muted underline">{t("common.back")}</Link>

        {/* Header */}
        <header className="appear flex items-start gap-5">
          <Avatar src={other.avatar} name={other.name} size={96} />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="h1">
                {isExplorer ? (
                  <Link href={`/insiders/${other.id}`} className="hover:underline">{other.name}</Link>
                ) : (
                  other.name
                )}
              </h1>
              <MeetupStatusBadge status={m.status} />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <VerifiedBadge level={other.verificationLevel} path={otherTrust?.verificationPath} at={otherTrust?.verifiedAt} />
              {other.country && <span>{t("meetups.inbox.country", { country: other.country })}</span>}
              {!isExplorer && other.linkedProfile && <span>{t("meetups.inbox.linked")}</span>}
              {!isExplorer && <Languages value={other.languages} />}
              {!isExplorer && stats && <span>{stats.held > 0 ? t("meetups.inbox.earlier", { n: stats.held }) : t("meetups.inbox.newGuest")}</span>}
              {!isExplorer && stats && stats.reviewCount > 0 && <span>★ {t("meetups.inbox.rating", { avg: stats.avgRating.toFixed(1) })}</span>}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span>
                {t("meetups.requested")}: <b className="text-ink">{formatDate(m.requestedDate, lang)}</b>
              </span>
              <CategoryChip category={m.topic} />
              <span>{t(`common.style.${m.style}` as TKey)}</span>
              <span>{t(`common.lang.${m.language}` as TKey)}</span>
              {isExplorer && <span>{t("meetups.group", { n: m.groupSize })}</span>}
            </div>
          </div>
          {m.matchScore > 0 && <MatchBadge score={m.matchScore} />}
        </header>
        {!isExplorer && (
          <p className={`h3 ${m.groupSize > 1 ? "inline-block rounded-pill bg-brand-tint px-4 py-2 text-on-brand-tint" : "text-ink"}`}>
            {t("meetups.inbox.group", { n: m.groupSize })}
          </p>
        )}

        {/* Steps */}
        {stepIdx >= 0 && (
          <ol className="flex gap-1 text-xs">
            {steps.map((s, i) => (
              <li key={s} className={`flex-1 rounded-pill px-2 py-1.5 text-center font-semibold ${i <= stepIdx ? "bg-brand text-on-brand" : "bg-raised text-muted"}`}>
                {i + 1}. {t(`meetups.steps.${s}`)}
              </li>
            ))}
          </ol>
        )}

        {sp.sos === "1" && (
          <Notice tone="danger">{t("meetups.safe.sosDone", { contact: user.trustedContact ?? t("meetups.safe.noContact") })}</Notice>
        )}
        {(sp.help === "1" || helpIncident) && <Notice tone="danger">{t("meetups.safe.endHelpDone")}</Notice>}

        {/* PENDING */}
        {m.status === "PENDING" && !isExplorer && (
<section className="appear space-y-4 border-t border-line pt-8">
            <div>
              <h2 className="h2">{t("meetups.intro")}</h2>
              <p className="mt-3 border-l-2 border-brand pl-4 text-base">“{m.message}”</p>
              <p className="mt-2 text-xs text-muted">{t("meetups.respondIn")}</p>
              <p className="mt-1 text-xs text-muted">{t("meetups.inbox.askFirst")}</p>
            </div>
            <h2 className="h2">{t("meetups.propose.title")}</h2>
            <ProposeForm
              meetupId={m.id}
              city={m.insider.city}
              places={places.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, label: p.name, emoji: p.safeSpot ? "🛡️" : p.kind === "landmark" ? "🏛️" : p.kind === "square" ? "⛲" : "☕", highlight: p.safeSpot, sublabel: p.area }))}
              defaultDate={isoDay(m.requestedDate) >= isoDay(nowDate) ? isoDay(m.requestedDate) : isoDay(nowDate)}
              minDate={isoDay(nowDate)}
            />
            <form action={declineMeetup}>
              <input type="hidden" name="meetupId" value={m.id} />
              <button className="min-h-11 cursor-pointer text-sm text-muted underline hover:text-ink">{t("meetups.propose.decline")}</button>
            </form>
          </section>
        )}
        {m.status === "PENDING" && isExplorer && <Notice>{t("meetups.proposal.waitingInsider")}</Notice>}

        {/* PROPOSED */}
        {m.status === "PROPOSED" && m.startsAt && m.endsAt && (
<section className="appear space-y-4 border-t border-line pt-8">
            <h2 className="h2">{t("meetups.proposal.title")}</h2>
            <p>
              <b className="tabular">{formatDateTime(m.startsAt, lang)}</b> – <span className="tabular">{formatTime(m.endsAt, lang)}</span>
            </p>
            {placeCard}
            {isExplorer ? (
              <>
                <p className="text-xs text-muted">{t("meetups.proposal.confirmNote")}</p>
                <div className="flex flex-wrap gap-2">
                  <form action={confirmMeetup}>
                    <input type="hidden" name="meetupId" value={m.id} />
                    <button className="btn-ok">
                    <StatusIcon name="check" />
                    {t("meetups.proposal.confirm")}</button>
                  </form>
                  <form action={cancelMeetup}>
                    <input type="hidden" name="meetupId" value={m.id} />
                    <button className="btn-ghost">{t("meetups.proposal.decline")}</button>
                  </form>
                </div>
              </>
            ) : (
              <>
                <Notice>{t("meetups.proposal.waitingExplorer")}</Notice>
                <details className="text-sm">
                  <summary className="cursor-pointer text-muted">{t("meetups.propose.title")}</summary>
                  <div className="mt-3">
                    <ProposeForm
                      meetupId={m.id}
                      city={m.insider.city}
                      places={places.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, label: p.name, emoji: p.safeSpot ? "🛡️" : "📍", highlight: p.safeSpot, sublabel: p.area }))}
                      defaultDate={isoDay(m.startsAt)}
                      minDate={isoDay(nowDate)}
                    />
                  </div>
                </details>
              </>
            )}
          </section>
        )}

        {/* CONFIRMED: the deal + Safe Meet */}
        {confirmed && m.startsAt && m.endsAt && (
<section className="appear space-y-4 border-t border-line pt-8">
            <h2 className="h2 flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-pill bg-success text-white">
                <StatusIcon name="check" size={16} />
              </span>
              {t("meetups.deal.title")}
            </h2>
            <p>
              <b className="tabular">{formatDateTime(m.startsAt, lang)}</b> – <span className="tabular">{formatTime(m.endsAt, lang)}</span>
            </p>
            {placeCard}
            <p className="text-sm">
              {showPhone ? (other.phone ? <b>{t("meetups.deal.phone", { phone: other.phone })}</b> : t("meetups.deal.noPhone")) : <span className="text-muted">{t("meetups.deal.phoneHidden")}</span>}
            </p>
          </section>
        )}

        {confirmed && m.startsAt && m.endsAt && (checkInWindow || sosVisible || canNoShow || endCheck !== "none") && (
<section className="appear space-y-4 border-t border-line pt-8">
            <div className="flex items-center justify-between">
              <h2 className="h2">{t("meetups.safe.title")}</h2>
              {sosVisible && (
                <form action={triggerSos} title={t("meetups.safe.sosHint")}>
                  <input type="hidden" name="meetupId" value={m.id} />
                  <button className="btn bg-error px-6 text-white hover:opacity-90">
                    <StatusIcon name="alert" />
                    {t("meetups.safe.sos")}
                  </button>
                </form>
              )}
            </div>
            {sosVisible && <p className="text-xs text-muted">{t("meetups.safe.sosHint")}</p>}
            {!user.trustedContact && <Notice tone="warn">{t("meetups.safe.trustedMissing")} <Link href="/profile" className="underline">{t("common.nav.profile")}</Link></Notice>}
            <div className="flex flex-wrap gap-3 text-sm">
              {m.explorerCheckIn ? (
                <FormOk>{t("meetups.safe.checkedIn", { name: m.explorer.name })}</FormOk>
              ) : (
                <span className="text-muted">○ {t("meetups.safe.notCheckedIn", { name: m.explorer.name })}</span>
              )}
              {m.insiderCheckIn ? (
                <FormOk>{t("meetups.safe.checkedIn", { name: m.insider.name })}</FormOk>
              ) : (
                <span className="text-muted">○ {t("meetups.safe.notCheckedIn", { name: m.insider.name })}</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {checkInWindow && !mineIn && (
                <form action={checkIn}>
                  <input type="hidden" name="meetupId" value={m.id} />
                  <button className="btn-ok">
                    <StatusIcon name="check" />
                    {t("meetups.safe.checkIn")}</button>
                </form>
              )}
              {canExtend && (
                <form action={extendMeetup}>
                  <input type="hidden" name="meetupId" value={m.id} />
                  <button className="btn-ghost">{t("meetups.safe.extend")}</button>
                </form>
              )}
              {canNoShow && (
                <form action={markNoShow}>
                  <input type="hidden" name="meetupId" value={m.id} />
                  <button className="btn-ghost">{t("meetups.safe.noShow", { name: other.name })}</button>
                </form>
              )}
            </div>
            {(mineIn || theirsIn) && <p className="text-xs text-muted">{t("meetups.safe.extended", { time: formatTime(m.endsAt, lang) })}</p>}
            {confirmed && !canNoShow && mineIn && !theirsIn && <p className="text-xs text-muted">{t("meetups.safe.noShowHint")}</p>}
            {endCheck === "ask" && (
              <Notice tone="warn">
                <p className="font-semibold">{t("meetups.safe.endAsk")}</p>
                <div className="mt-2 flex gap-2">
                  <form action={answerEndCheck}>
                    <input type="hidden" name="meetupId" value={m.id} />
                    <input type="hidden" name="answer" value="ok" />
                    <button className="btn-ok">
                    <StatusIcon name="check" />
                    {t("meetups.safe.endOk")}</button>
                  </form>
                  <form action={answerEndCheck}>
                    <input type="hidden" name="meetupId" value={m.id} />
                    <input type="hidden" name="answer" value="help" />
                    <button className="btn bg-error text-white hover:opacity-90">
                      <StatusIcon name="alert" />
                      {t("meetups.safe.endHelp")}
                    </button>
                  </form>
                </div>
              </Notice>
            )}
            {endCheck === "escalated" && (
              <>
                <Notice tone="danger">{t("meetups.safe.escalated")}</Notice>
                <form action={answerEndCheck}>
                  <input type="hidden" name="meetupId" value={m.id} />
                  <input type="hidden" name="answer" value="ok" />
                  <button className="btn-ok">
                    <StatusIcon name="check" />
                    {t("meetups.safe.endOk")}</button>
                </form>
              </>
            )}
            {endCheck === "ok" && !helpIncident && <FormOk>{t("meetups.safe.okDone")}</FormOk>}
          </section>
        )}

        {showUpsell && m.place && (
<section className="appear space-y-4 border-t border-line pt-8">
            <h2 className="h2">{t("meetups.upsell.title")}</h2>
            <p className="text-sm text-muted">{t("meetups.upsell.text", { place: m.place.name })}</p>
            <Link href="/pass" className="btn-secondary">{t("meetups.upsell.cta")}</Link>
          </section>
        )}

        {/* End states */}
        {m.status === "DECLINED" && <Notice tone="warn">{t("meetups.declined")}</Notice>}
        {m.status === "CANCELLED" && <Notice tone="warn">{t("meetups.cancelled")}</Notice>}
        {m.status === "NO_SHOW" && (
          <Notice tone="danger">
            <b>{t("meetups.noShowState.title")}</b>
            <p>
              {m.noShowUserId === user.id
                ? t("meetups.noShowState.you")
                : isExplorer
                  ? t("meetups.noShowState.explorerGuarantee")
                  : t("meetups.noShowState.insiderNoShow", { name: other.name })}
            </p>
          </Notice>
        )}
        {m.status === "COMPLETED" && !isExplorer && (
          <Notice tone="ok">
            <b>{t("meetups.completed.title")}</b>
            <p>{m.pointsAwarded > 0 ? t("meetups.completed.points", { n: m.pointsAwarded }) : t("meetups.completed.noPoints")}</p>
          </Notice>
        )}

        {/* Reviews */}
        {canReview && (
<section className="appear space-y-4 border-t border-line pt-8">
            <h2 className="h2">{t("meetups.review.title")}</h2>
            {otherReview && <p className="text-sm font-semibold text-brand">{t("meetups.review.otherWaiting")}</p>}
            <ReviewForm meetupId={m.id} />
          </section>
        )}
        {myReview && !published && <Notice tone="ok">{t("meetups.review.waiting")}</Notice>}
        {published && m.reviews.length > 0 && (
<section className="appear space-y-4 border-t border-line pt-8">
            <h2 className="h2">{t("meetups.review.published")}</h2>
            {[otherReview, myReview].filter((r): r is NonNullable<typeof r> => !!r).map((r) => (
              <div key={r.id} className="space-y-1 border-t border-line pt-4 text-sm first:border-0 first:pt-0">
                <div className="flex items-center justify-between">
                  <b>{r.authorId === user.id ? t("meetups.review.yours") : t("meetups.review.from", { name: other.name })}</b>
                  <span className="tabular">★ {avgReview(r).toFixed(1)}</span>
                </div>
                <div className="flex flex-wrap gap-x-4 text-xs text-muted">
                  {CRITERIA.map((c) => (
                    <span key={c}>
                      {t(`meetups.review.criteria.${c}`)}: {r[c]}
                    </span>
                  ))}
                </div>
                {r.comment && <p className="text-muted">{r.comment}</p>}
              </div>
            ))}
          </section>
        )}

        {canCancel && (
          <form action={cancelMeetup} className="space-y-1">
            <input type="hidden" name="meetupId" value={m.id} />
            {lateCancel && <FormMessage tone="warning" className="text-xs">{t("meetups.cancelLate")}</FormMessage>}
            <button className="min-h-11 cursor-pointer text-sm text-muted underline hover:text-ink">{t("meetups.cancel")}</button>
          </form>
        )}

        <div className="flex flex-wrap items-start gap-6">
          <ReportForm targetId={other.id} meetupId={m.id} />
          <form action={blockUser}>
            <input type="hidden" name="targetId" value={other.id} />
            <button className="min-h-11 cursor-pointer text-sm text-muted underline hover:text-ink" title={t("meetups.block.confirm")}>
              {t("meetups.block.button")}
            </button>
          </form>
        </div>
      </div>

      {/* Chat */}
      <aside className="lg:col-span-2">
        <div className="appear sticky top-20 flex max-h-[80vh] flex-col gap-4 border-t border-line pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <h2 className="h2">{t("meetups.chat.title")}</h2>
          {chatFilterActive(m.status) && chatOpen && (
            <p className="flex items-start gap-2 text-xs text-ink">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-pill bg-info text-white">
                <StatusIcon name="info" size={12} />
              </span>
              {t("meetups.chat.filterOn")}
            </p>
          )}
          <div className="flex-1 space-y-2 overflow-y-auto">
            {m.messages.length === 0 && <p className="text-sm text-muted">{t("meetups.chat.empty")}</p>}
            {m.messages.map((msg) => {
              const mine = msg.senderId === user.id;
              return (
                <div key={msg.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                  <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${mine ? "bg-brand text-on-brand" : "bg-raised text-ink"}`}>{msg.body}</div>
                  <div className="flex items-center gap-2 px-1 text-xs text-muted">
                    <span>
                      {mine ? t("meetups.chat.you") : other.name} · {formatTime(msg.createdAt, lang)}
                    </span>
                    {!mine && <ReportForm targetId={msg.senderId} meetupId={m.id} messageId={msg.id} compact />}
                  </div>
                </div>
              );
            })}
          </div>
          {locksAt && !locked && <p className="text-xs text-muted">{t("meetups.chat.locksOn", { date: formatDate(locksAt, lang) })}</p>}
          {m.keepChatExplorer && m.keepChatInsider && <FormOk>{t("meetups.chat.keptOpen")}</FormOk>}
          {["CONFIRMED", "COMPLETED"].includes(m.status) && (
            <form action={toggleKeepChat} className="space-y-1 text-xs">
              <input type="hidden" name="meetupId" value={m.id} />
              <p className="text-muted">
                {t("meetups.chat.keepState", { me: t(myKeep ? "meetups.chat.keepYes" : "meetups.chat.keepNo"), them: t(theirKeep ? "meetups.chat.keepYes" : "meetups.chat.keepNo") })}
              </p>
              <button className="btn-ghost text-xs">{t(myKeep ? "meetups.chat.keepClose" : "meetups.chat.keepOpen")}</button>
            </form>
          )}
          {chatOpen ? (
            <ChatForm meetupId={m.id} />
          ) : (
            <p className="text-sm text-muted">{t(locked ? "meetups.chat.locked" : "meetups.chat.closed")}</p>
          )}
        </div>
      </aside>
    </div>
  );
}
