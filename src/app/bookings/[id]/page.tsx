import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getT } from "@/i18n/server";
import { formatDateTime, formatDuration, formatEur } from "@/i18n/format";
import { BookingStatusBadge, Notice } from "@/components/ui";

export default async function BookingPage({ params }: PageProps<"/bookings/[id]">) {
  const user = await requireUser("EXPLORER");
  const { t, lang } = await getT();
  const { id } = await params;
  const b = await db.booking.findUnique({
    where: { id },
    include: { tour: { include: { agency: { select: { name: true, logo: true, licenseNo: true } } } }, slot: true },
  });
  // Server-side authorization: someone else's booking is a 404.
  if (!b || b.explorerId !== user.id) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link href="/bookings" className="text-sm text-muted underline">{t("guided.bookings.all")}</Link>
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
        {b.status === "REJECTED" && <Notice tone="danger">{t("guided.bookings.refunded", { amount: formatEur(b.totalPrice) })}</Notice>}

        <div className="rounded-2xl bg-brand-soft p-4 text-center">
          <div className="text-xs text-muted">{t("guided.bookings.code")}</div>
          <div className="font-mono text-2xl font-bold tracking-widest">{b.code}</div>
        </div>

        <dl className="grid grid-cols-2 gap-2 text-sm">
          <dt className="text-muted">{t("guided.bookings.when")}</dt>
          <dd>{formatDateTime(b.slot.startsAt, lang)} · {formatDuration(b.tour.durationMinutes, lang)}</dd>
          <dt className="text-muted">{t("guided.booking.group")}</dt>
          <dd>{t("guided.bookings.group", { n: b.groupSize })}</dd>
          <dt className="text-muted">{t("guided.detail.by")}</dt>
          <dd>
            {b.tour.agency.logo} {b.tour.agency.name} <span className="text-xs text-ok">✔ {t("common.badge.licensed")}</span>
          </dd>
          <dt className="text-muted">{t("guided.bookings.total")}</dt>
          <dd className="font-semibold">
            {formatEur(b.totalPrice)}
            {b.discount > 0 && <span className="ml-2 text-xs text-ok">{t("guided.bookings.discountApplied", { amount: formatEur(b.discount) })}</span>}
          </dd>
        </dl>
      </div>
    </div>
  );
}
