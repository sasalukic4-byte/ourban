import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getT } from "@/i18n/server";
import type { TKey } from "@/i18n/dictionaries";
import { formatDateTime, formatDuration, formatEur } from "@/i18n/format";
import { BookingStatusBadge, Notice, StatusIcon } from "@/components/ui";
import { ACTIVE_BOOKING_STATUSES, badDayCheck, canCancelFree, canMoveTo, canReportProblem, canReviewTour, tourEnd } from "@/lib/booking-rules";
import { badDayContext, freeSeats } from "@/lib/guided";
import { badDayCancel, badDayMove, cancelBooking, reportProblem, reviewTour } from "@/app/actions/guided";

const MESSAGES = ["cancelled", "badDayCancelled", "badDayMoved", "problem", "reviewed"] as const;
const ERRORS: Record<string, string> = {
  notAllowed: "guided.bookings.errNotAllowed",
  text: "guided.bookings.errText",
  noPass: "guided.bookings.badDayNoPass",
  used: "guided.bookings.badDayUsed",
  tooLate: "guided.bookings.badDayTooLate",
  useFree: "guided.bookings.cancelFreeHint",
  inactive: "guided.bookings.errNotAllowed",
};

export default async function BookingPage({ params, searchParams }: PageProps<"/bookings/[id]">) {
  const user = await requireUser("EXPLORER");
  const { t, lang } = await getT();
  const { id } = await params;
  const sp = await searchParams;
  const b = await db.booking.findUnique({
    where: { id },
    include: {
      tour: {
        include: {
          agency: { select: { name: true, logo: true, licenseNo: true, phone: true, website: true, instagram: true } },
          slots: {
            where: { startsAt: { gt: new Date() } },
            orderBy: { startsAt: "asc" },
            take: 12,
            include: { bookings: { where: { status: { in: [...ACTIVE_BOOKING_STATUSES] } }, select: { groupSize: true } } },
          },
        },
      },
      slot: true,
    },
  });
  // Server-side authorization: someone else's booking is a 404.
  if (!b || b.explorerId !== user.id) notFound();

  const now = new Date();
  const state = { status: b.status, startsAt: b.slot.startsAt, durationMinutes: b.tour.durationMinutes, problemReportedAt: b.problemReportedAt };
  const freeCancel = canCancelFree(state, now);
  const ctx = await badDayContext(user, now);
  const badDay = badDayCheck(state, ctx, now);
  const moveSlots = b.tour.slots.filter((s) => canMoveTo({ id: s.id, startsAt: s.startsAt, free: freeSeats(s) }, b.slotId, b.groupSize, now));
  const reportable = canReportProblem(state, now);
  let reviewable = canReviewTour(state, now);
  if (reviewable) {
    const existing = await db.tourReview.findFirst({
      where: { tourId: b.tourId, source: "APP", authorName: user.name, createdAt: { gte: tourEnd(b.slot.startsAt, b.tour.durationMinutes) } },
      select: { id: true },
    });
    reviewable = !existing;
  }
  // Anti-bypass: the organiser's contacts only after payment (every in-app booking is paid; not after a refund).
  const paid = b.status === "PENDING" || b.status === "CONFIRMED";
  const contacts = [
    b.tour.agency.phone && { label: t("guided.bookings.contactPhone"), value: b.tour.agency.phone, href: `tel:${b.tour.agency.phone.replace(/\s/g, "")}` },
    b.tour.agency.website && { label: t("guided.bookings.contactWebsite"), value: b.tour.agency.website, href: b.tour.agency.website.startsWith("http") ? b.tour.agency.website : `https://${b.tour.agency.website}` },
    b.tour.agency.instagram && {
      label: t("guided.bookings.contactInstagram"),
      value: b.tour.agency.instagram,
      href: `https://instagram.com/${b.tour.agency.instagram.replace(/^@/, "")}`,
    },
  ].filter((c): c is { label: string; value: string; href: string } => Boolean(c));

  const m = typeof sp.m === "string" && (MESSAGES as readonly string[]).includes(sp.m) ? sp.m : null;
  const err = typeof sp.err === "string" ? ERRORS[sp.err] : undefined;
  const amount = formatEur(b.totalPrice);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link href="/bookings" className="text-sm text-muted underline">{t("guided.bookings.all")}</Link>

      {m === "cancelled" && <Notice tone="ok">{t("guided.bookings.cancelled", { amount: formatEur(b.refundAmount) })}</Notice>}
      {m === "badDayCancelled" && <Notice tone="ok">{t("guided.bookings.cancelledBadDay", { amount: formatEur(b.refundAmount) })}</Notice>}
      {m === "badDayMoved" && <Notice tone="ok">{t("guided.bookings.movedBadDay")}</Notice>}
      {m === "reviewed" && <Notice tone="ok">{t("guided.bookings.reviewDone")}</Notice>}
      {err && <Notice tone="danger">{t(err as TKey)}</Notice>}

      <div className="card space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="h2">{t("guided.bookings.detailTitle", { code: b.code })}</h1>
            <Link href={`/guided/${b.tourId}`} className="text-sm text-muted hover:underline">{b.tour.title}</Link>
          </div>
          <BookingStatusBadge status={b.status} />
        </div>

        {b.status === "PENDING" && <Notice tone="info">{t("guided.bookings.pending")}</Notice>}
        {b.status === "CONFIRMED" && <Notice tone="ok">{t("guided.bookings.confirmed")}</Notice>}
        {b.status === "REJECTED" && <Notice tone="danger">{t("guided.bookings.refunded", { amount })}</Notice>}
        {b.status === "CANCELLED" && !m && (
          <Notice tone="info">
            {t(b.badDay ? "guided.bookings.cancelledBadDay" : "guided.bookings.cancelled", { amount: formatEur(b.refundAmount) })}
          </Notice>
        )}
        {b.badDay && b.status !== "CANCELLED" && m !== "badDayMoved" && <Notice tone="info">{t("guided.bookings.movedBadDay")}</Notice>}

        <div className="rounded-lg bg-brand-tint p-4 text-center text-on-brand-tint">
          <div className="text-xs">{t("guided.bookings.code")}</div>
          <div className="font-mono text-2xl font-bold tracking-widest">{b.code}</div>
        </div>

        <dl className="grid grid-cols-2 gap-2 text-sm">
          <dt className="text-muted">{t("guided.bookings.when")}</dt>
          <dd>{formatDateTime(b.slot.startsAt, lang)} · {formatDuration(b.tour.durationMinutes, lang)}</dd>
          <dt className="text-muted">{t("guided.booking.group")}</dt>
          <dd>{t("guided.bookings.group", { n: b.groupSize })}</dd>
          <dt className="text-muted">{t("guided.detail.by")}</dt>
          <dd>
            {b.tour.agency.logo} {b.tour.agency.name} <span className="ml-1 inline-flex items-center gap-1 rounded-pill bg-success px-2.5 py-1 text-xs leading-4 font-semibold text-white"><StatusIcon name="check" size={13} />{t("common.badge.licensed")}</span>
          </dd>
          <dt className="text-muted">{t("guided.bookings.total")}</dt>
          <dd className="tabular font-semibold">
            {amount}
            {b.discount > 0 && <span className="ml-2 rounded-pill bg-lime px-2.5 py-1 text-xs font-semibold text-on-lime">{t("guided.bookings.discountApplied", { amount: formatEur(b.discount) })}</span>}
          </dd>
        </dl>
        {paid && <p className="text-xs text-muted">{t("guided.bookings.escrow")}</p>}
      </div>

      {paid && (
        <div className="card space-y-2">
          <h2 className="font-semibold">{t("guided.bookings.contactsTitle")}</h2>
          {contacts.length === 0 && <p className="text-sm text-muted">{t("guided.bookings.contactsNone")}</p>}
          <ul className="space-y-1 text-sm">
            {contacts.map((c) => (
              <li key={c.label}>
                <span className="text-muted">{c.label}:</span>{" "}
                <a href={c.href} className="underline" target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
                  {c.value}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">{t("guided.bookings.contactsNote")}</p>
        </div>
      )}

      {paid && now < b.slot.startsAt && (
        <div className="card space-y-4">
          <div className="space-y-2">
            <h2 className="font-semibold">{t("guided.bookings.cancelTitle")}</h2>
            {freeCancel ? (
              <form action={cancelBooking} className="space-y-1">
                <input type="hidden" name="bookingId" value={b.id} />
                <button className="btn-ghost">{t("guided.bookings.cancelFree", { amount })}</button>
                <p className="text-xs text-muted">{t("guided.bookings.cancelFreeHint")}</p>
              </form>
            ) : (
              <p className="text-sm text-muted">{t("guided.bookings.cancelClosed")}</p>
            )}
          </div>

          {!freeCancel && (
            <div className="space-y-2 border-t border-line pt-4">
              <h2 className="font-semibold">{t("guided.bookings.badDayTitle")}</h2>
              <p className="text-sm text-muted">{t("guided.bookings.badDayHint")}</p>
              {badDay.ok ? (
                <>
                  {moveSlots.length > 0 ? (
                    <form action={badDayMove} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="bookingId" value={b.id} />
                      <label className="text-sm">
                        <span className="mb-1 block">{t("guided.bookings.badDayMove")}</span>
                        <select name="slotId" className="input" required>
                          {moveSlots.map((s) => (
                            <option key={s.id} value={s.id}>
                              {formatDateTime(s.startsAt, lang)} · {t("guided.detail.seatsFree", { n: freeSeats(s) })}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button className="btn-primary">{t("guided.bookings.badDayMoveButton")}</button>
                    </form>
                  ) : (
                    <p className="text-sm text-muted">{t("guided.bookings.badDayNoSlots")}</p>
                  )}
                  <form action={badDayCancel}>
                    <input type="hidden" name="bookingId" value={b.id} />
                    <button className="btn-ghost">{t("guided.bookings.badDayCancel", { amount })}</button>
                  </form>
                </>
              ) : (
                <p className="text-sm text-muted">
                  {badDay.reason === "noPass" && (
                    <>
                      {t("guided.bookings.badDayNoPass")} <Link href="/pass" className="underline">{t("guided.favorite.upsellButton")}</Link>
                    </>
                  )}
                  {badDay.reason === "used" && t("guided.bookings.badDayUsed")}
                  {badDay.reason === "tooLate" && t("guided.bookings.badDayTooLate")}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {(reportable || b.problemReportedAt) && (
        <div className="card space-y-2">
          <h2 className="font-semibold">{t("guided.bookings.problemTitle")}</h2>
          {b.problemReportedAt ? (
            <Notice tone="info">{t("guided.bookings.problemReported", { amount })}</Notice>
          ) : (
            <form action={reportProblem} className="space-y-2">
              <input type="hidden" name="bookingId" value={b.id} />
              <p className="text-sm text-muted">{t("guided.bookings.problemHint", { amount })}</p>
              <textarea name="note" className="input min-h-24" minLength={10} maxLength={1000} required placeholder={t("guided.bookings.problemPlaceholder")} />
              <button className="btn-ghost">{t("guided.bookings.problemSend")}</button>
            </form>
          )}
        </div>
      )}

      {reviewable && (
        <form action={reviewTour} className="card space-y-2">
          <h2 className="font-semibold">{t("guided.bookings.reviewTitle")}</h2>
          <input type="hidden" name="bookingId" value={b.id} />
          <label className="block text-sm">
            <span className="mb-1 block">{t("guided.bookings.reviewRating")}</span>
            <select name="rating" className="input" defaultValue="5">
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{"★".repeat(n)}</option>
              ))}
            </select>
          </label>
          <textarea name="text" className="input min-h-24" minLength={10} maxLength={1000} required placeholder={t("guided.bookings.reviewPlaceholder")} />
          <button className="btn-primary">{t("guided.bookings.reviewSend")}</button>
        </form>
      )}
    </div>
  );
}
