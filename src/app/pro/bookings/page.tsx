import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { payoutSchedule } from "@/lib/pass";
import { POINTS } from "@/lib/rules";
import { getT } from "@/i18n/server";
import { formatDate, formatDateTime, formatEur } from "@/i18n/format";
import { BookingStatusBadge, LevelBadge, StatusIcon } from "@/components/ui";
import { respondBooking } from "../../actions/pro";
import { agencyOf, LicenseBanner } from "../shared";
import { Avatar } from "@/components/avatar";

function now() {
  return new Date();
}

export default async function ProBookingsPage() {
  const user = await requireUser("PRO_GUIDE");
  const { t, lang } = await getT();
  const agency = await agencyOf(user);
  if (!agency) return <p className="appear text-muted">{t("pro.noAgency")}</p>;

  const [bookings, slots] = await Promise.all([
    db.booking.findMany({
      where: { tour: { agencyId: agency.id } },
      orderBy: { createdAt: "desc" },
      include: {
        tour: { select: { title: true, durationMinutes: true } },
        slot: true,
        // Only what the Pro Guide needs to accept a guest: first name, country, verification level.
        explorer: { select: { name: true, country: true, verificationLevel: true, avatar: true } },
      },
    }),
    db.tourSlot.findMany({
      where: { tour: { agencyId: agency.id }, startsAt: { gt: now() } },
      orderBy: { startsAt: "asc" },
      take: 12,
      include: { tour: { select: { title: true } }, bookings: { where: { status: { in: ["PENDING", "CONFIRMED"] } }, select: { groupSize: true } } },
    }),
  ]);
  const pending = bookings.filter((b) => b.status === "PENDING");
  const other = bookings.filter((b) => b.status !== "PENDING");

  const card = (b: (typeof bookings)[number]) => {
    const net = b.totalPrice - b.commission;
    return (
      <div key={b.id} className="card space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="h3">{b.tour.title}</h3>
            <div className="text-sm text-muted">
              {formatDateTime(b.slot.startsAt, lang)} · {t("pro.bookings.group", { n: b.groupSize })} · {b.code}
            </div>
          </div>
          <BookingStatusBadge status={b.status} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Avatar src={b.explorer.avatar} name={b.explorer.name} size={32} />
          <span className="font-semibold">{b.explorer.name}</span>
          <span className="text-muted">· {b.explorer.country ?? t("pro.bookings.noCountry")}</span>
          <LevelBadge level={b.explorer.verificationLevel} />
        </div>
        {b.referrerId && <p className="chip">{t("pro.bookings.referral", { n: POINTS.tourReferral })}</p>}
        <dl className="grid grid-cols-2 gap-1 text-sm sm:grid-cols-3">
          <div><dt className="text-xs text-muted">{t("pro.bookings.total")}</dt><dd className="tabular">{formatEur(b.totalPrice)}</dd></div>
          <div><dt className="text-xs text-muted">{t("pro.bookings.commission")}</dt><dd className="tabular">−{formatEur(b.commission)}</dd></div>
          <div><dt className="text-xs text-muted">{t("pro.bookings.net")}</dt><dd className="tabular font-semibold">{formatEur(net)}</dd></div>
        </dl>
        {b.status === "CANCELLED" && b.cancelledAt && (
          <p className="text-sm text-muted">
            {t("pro.bookings.cancelledLine", { date: formatDateTime(b.cancelledAt, lang), amount: formatEur(b.refundAmount) })}
          </p>
        )}
        {b.badDay && (
          <p className="flex items-start gap-2 text-xs text-ink">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-pill bg-info text-white">
              <StatusIcon name="info" size={12} />
            </span>
            {t(b.status === "CANCELLED" ? "pro.bookings.badDayCancel" : "pro.bookings.badDayMoved")}
          </p>
        )}
        {b.problemReportedAt && (
          <p className="flex items-start gap-2 text-xs text-ink">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-pill bg-warning text-white">
              <StatusIcon name="alert" size={12} />
            </span>
            {t("pro.bookings.problem", { date: formatDateTime(b.problemReportedAt, lang), note: b.problemNote ?? "" })}
          </p>
        )}
        {(b.status === "PENDING" || b.status === "CONFIRMED") && !b.problemReportedAt && (
          <div className="text-xs text-muted">
            <span className="font-semibold">{t("pro.bookings.payout")}: </span>
            {payoutSchedule(b.slot.startsAt, b.tour.durationMinutes, net)
              .map((p) => t("pro.bookings.payoutLine", { date: formatDate(p.at, lang), amount: formatEur(p.amount) }))
              .join(" · ")}
          </div>
        )}
        {b.status === "PENDING" && (
          <div className="flex gap-2">
            <form action={respondBooking}>
              <input type="hidden" name="bookingId" value={b.id} />
              <input type="hidden" name="decision" value="confirm" />
              <button className="btn-ok">
                <StatusIcon name="check" />
                {t("pro.bookings.confirm")}
              </button>
            </form>
            <form action={respondBooking}>
              <input type="hidden" name="bookingId" value={b.id} />
              <input type="hidden" name="decision" value="reject" />
              <button className="btn-ghost">{t("pro.bookings.reject")}</button>
            </form>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-12">
      <header className="appear space-y-3">
        <Link href="/pro" className="inline-flex min-h-11 items-center text-sm text-muted underline">{t("common.back")}</Link>
        <h1 className="h1">{t("pro.bookings.title")}</h1>
        <LicenseBanner t={t} status={agency.status} license={agency.licenseNo} />
      </header>

      <div className="appear grid gap-10 md:grid-cols-3">
        <div className="space-y-3 md:col-span-2">
          <h2 className="h2">{t("pro.bookings.pending")} ({pending.length})</h2>
          {pending.length === 0 && <p className="text-sm text-muted">{t("pro.bookings.empty")}</p>}
          {pending.map(card)}
          {other.length > 0 && <h2 className="h2 pt-8">{t("pro.bookings.other")}</h2>}
          {other.map(card)}
        </div>
        <aside className="space-y-4">
          <h2 className="h2">{t("pro.bookings.calendar")}</h2>
          <div className="divide-y divide-line text-sm">
            {slots.length === 0 && <p className="text-muted">{t("pro.slots.none")}</p>}
            {slots.map((s) => {
              const booked = s.bookings.reduce((n, b) => n + b.groupSize, 0);
              return (
                <div key={s.id} className="space-y-1.5 py-3 first:pt-0">
                  <div className="flex justify-between gap-2">
                    <span className="truncate">{s.tour.title}</span>
                    <span className="tabular shrink-0 text-xs text-muted">{formatDateTime(s.startsAt, lang)}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-line">
                    <div className="h-full bg-brand" style={{ width: `${Math.min(100, (100 * booked) / s.capacity)}%` }} />
                  </div>
                  <div className="text-xs text-muted">{t("pro.bookings.freeSeats", { free: s.capacity - booked, cap: s.capacity })}</div>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-muted">{t("pro.bookings.payoutRule")}</p>
        </aside>
      </div>
    </div>
  );
}
