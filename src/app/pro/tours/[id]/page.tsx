import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { listingQuality } from "@/lib/catalog";
import { getT } from "@/i18n/server";
import { formatDateTime } from "@/i18n/format";
import { removeSlot } from "../../../actions/pro";
import { TourForm } from "../../tour-form";
import { agencyOf, qualityText } from "../../shared";
import { SlotForm } from "./slot-form";

function now() {
  return new Date();
}

export default async function EditTourPage({ params }: PageProps<"/pro/tours/[id]">) {
  const user = await requireUser("PRO_GUIDE");
  const { t, lang } = await getT();
  const { id } = await params;
  const agency = await agencyOf(user);
  const tour = await db.tour.findUnique({
    where: { id },
    include: {
      slots: {
        where: { startsAt: { gt: now() } },
        orderBy: { startsAt: "asc" },
        include: { bookings: { where: { status: { in: ["PENDING", "CONFIRMED"] } }, select: { groupSize: true } } },
      },
    },
  });
  // Ownership: only the agency that owns the tour can edit it.
  if (!agency || !tour || tour.agencyId !== agency.id) notFound();
  const q = listingQuality({ ...tour, slotCount: tour.slots.length });

  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <header className="appear space-y-3">
      <Link href="/pro" className="inline-flex min-h-11 items-center text-sm text-muted underline">{t("common.back")}</Link>
      <h1 className="h1">{t("pro.form.titleEdit")}</h1>
      <div className="max-w-xl space-y-2 pt-2">
        <div className="text-sm font-semibold">{t("pro.stats.quality")}: {qualityText(t, q)}</div>
        <div className="h-2 overflow-hidden rounded-full bg-line">
          <div className="h-full bg-brand" style={{ width: `${q.pct}%` }} />
        </div>
      </div>
      </header>
      <TourForm initial={tour} />

      <section className="appear max-w-xl space-y-4 border-t border-line pt-8">
        <h2 className="h2">{t("pro.slots.title")}</h2>
        {tour.slots.length === 0 && <p className="text-sm text-muted">{t("pro.slots.none")}</p>}
        <ul className="divide-y divide-line text-sm">
          {tour.slots.map((s) => {
            const booked = s.bookings.reduce((n, b) => n + b.groupSize, 0);
            return (
              <li key={s.id} className="flex items-center justify-between gap-2 py-2">
                <span className="tabular">{formatDateTime(s.startsAt, lang)}</span>
                <span className="text-muted">
                  {t("pro.bookings.freeSeats", { free: s.capacity - booked, cap: s.capacity })} · {t("pro.slots.booked", { n: booked })}
                </span>
                {booked === 0 ? (
                  <form action={removeSlot}>
                    <input type="hidden" name="slotId" value={s.id} />
                    <button className="min-h-11 text-sm text-muted underline hover:text-ink">{t("pro.slots.remove")}</button>
                  </form>
                ) : (
                  <span className="text-xs text-muted" title={t("pro.slots.cantRemove")}>🔒</span>
                )}
              </li>
            );
          })}
        </ul>
        <SlotForm tourId={tour.id} defaultCapacity={tour.maxGroup} />
      </section>
    </div>
  );
}
