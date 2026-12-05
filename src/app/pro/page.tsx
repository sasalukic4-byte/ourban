import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { listingQuality } from "@/lib/catalog";
import { getT } from "@/i18n/server";
import { formatDuration, formatEur } from "@/i18n/format";
import { CategoryChip, Stars } from "@/components/ui";
import { agencyOf, LicenseBanner, qualityText } from "./shared";

function now() {
  return new Date();
}

export default async function ProDashboard() {
  const user = await requireUser("PRO_GUIDE");
  const { t, lang } = await getT();
  const agency = await agencyOf(user);
  if (!agency) return <p className="card text-muted">{t("pro.noAgency")}</p>;

  const tours = await db.tour.findMany({
    where: { agencyId: agency.id },
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { bookings: { where: { status: { not: "REJECTED" } } } } },
      slots: { where: { startsAt: { gt: now() } }, select: { id: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">
            {agency.logo} {agency.name}
          </h1>
          <p className="text-muted">{t("pro.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/pro/bookings" className="btn-ghost">{t("pro.bookings.title")}</Link>
          <Link href="/pro/tours/new" className="btn-primary">{t("pro.newTour")}</Link>
        </div>
      </div>
      <LicenseBanner t={t} status={agency.status} license={agency.licenseNo} />

      {tours.length === 0 && <p className="card text-muted">{t("pro.noTours")}</p>}
      <div className="space-y-4">
        {tours.map((tour) => {
          const q = listingQuality({ ...tour, slotCount: tour.slots.length });
          const bookings = tour._count.bookings;
          const conversion = tour.views > 0 ? ((100 * bookings) / tour.views).toFixed(1) : "0";
          return (
            <div key={tour.id} className="card space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-2xl">{tour.photos.split(",")[0] || agency.logo}</span>
                <span className="text-lg font-semibold">{tour.title}</span>
                <CategoryChip category={tour.category} />
                {!tour.active && <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs">{t("pro.inactive")}</span>}
                <span className="ml-auto text-sm text-muted">
                  {formatEur(tour.price)}
                  {t("common.perPerson")} · {formatDuration(tour.durationMinutes, lang)}
                </span>
                <Link href={`/pro/tours/${tour.id}`} className="btn-ghost py-1.5!">{t("pro.edit")}</Link>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-5">
                {[
                  { k: t("pro.stats.views"), v: tour.views },
                  { k: t("pro.stats.opens"), v: tour.opens },
                  { k: t("pro.stats.bookings"), v: bookings },
                  { k: t("pro.stats.conversion"), v: `${conversion}%` },
                ].map((s) => (
                  <div key={s.k} className="rounded-xl bg-cream p-2">
                    <div className="text-xl font-bold">{s.v}</div>
                    <div className="text-xs text-muted">{s.k}</div>
                  </div>
                ))}
                <div className="rounded-xl bg-cream p-2">
                  <div className="pt-1"><Stars avg={tour.rating} count={tour.reviewCount} /></div>
                  <div className="text-xs text-muted">{t("pro.stats.rating")}</div>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold">{t("pro.stats.quality")}: {qualityText(t, q)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-line">
                  <div className={`h-full ${q.pct >= 80 ? "bg-ok" : "bg-brand"}`} style={{ width: `${q.pct}%` }} />
                </div>
                {q.pct < 100 && <p className="text-xs text-muted">{t("pro.qualityHint")}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
