import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getT } from "@/i18n/server";
import { formatDateTime, formatEur } from "@/i18n/format";
import { BookingStatusBadge } from "@/components/ui";
import { TourPhoto, firstPhoto } from "@/components/tour-photo";

export default async function BookingsPage() {
  const user = await requireUser("EXPLORER");
  const { t, lang } = await getT();
  const bookings = await db.booking.findMany({
    where: { explorerId: user.id },
    orderBy: { createdAt: "desc" },
    include: { tour: { select: { title: true, photos: true, agency: { select: { name: true, logo: true } } } }, slot: true },
  });

  return (
    <div className="space-y-12">
      <header className="appear space-y-2">
        <Link href="/guided" className="text-sm text-muted underline">{t("guided.backToCatalog")}</Link>
        <h1 className="h1">{t("guided.bookings.title")}</h1>
      </header>
      {bookings.length === 0 && <p className="appear text-muted">{t("guided.bookings.empty")}</p>}
      <div className="appear space-y-3">
        {bookings.map((b) => (
          <Link key={b.id} href={`/bookings/${b.id}`} className="card flex items-center gap-4 hover:bg-brand-tint">
            <TourPhoto src={firstPhoto(b.tour.photos, b.tour.agency.logo)} alt={b.tour.title} className="h-12 w-12" sizes="48px" />
            <div className="min-w-0 flex-1">
              <h3 className="h3">{b.tour.title}</h3>
              <div className="text-sm text-muted">
                {formatDateTime(b.slot.startsAt, lang)} · {t("guided.bookings.group", { n: b.groupSize })} · {b.code}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <BookingStatusBadge status={b.status} />
              <span className="text-sm font-semibold">{formatEur(b.totalPrice)}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
