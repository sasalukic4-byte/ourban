import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { listingQuality } from "@/lib/catalog";
import { getT } from "@/i18n/server";
import { formatDate, formatDuration, formatEur } from "@/i18n/format";
import type { TKey } from "@/i18n/dictionaries";
import { CategoryChip, Stars } from "@/components/ui";
import { agencyOf, LicenseBanner, qualityText } from "./shared";
import { ContactsForm } from "./contacts-form";
import { freeInsights } from "./insights";

const DAY = 86_400_000;

function now() {
  return new Date();
}

export default async function ProDashboard() {
  const user = await requireUser("PRO_GUIDE");
  const { t, lang } = await getT();
  const agency = await agencyOf(user);
  if (!agency) return <p className="card text-muted">{t("pro.noAgency")}</p>;

  const n = now();
  const daysLeft = agency.licenseExpiresAt ? Math.ceil((agency.licenseExpiresAt.getTime() - n.getTime()) / DAY) : null;
  const paused = daysLeft !== null && daysLeft <= 0;
  const commissionFree = agency.commissionFreeUntil && agency.commissionFreeUntil > n ? agency.commissionFreeUntil : null;
  const rate = Math.round(agency.commissionRate * 100);
  const insights = await freeInsights(agency);

  const tours = await db.tour.findMany({
    where: { agencyId: agency.id },
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { bookings: { where: { status: { in: ["PENDING", "CONFIRMED"] } } } } },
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

      <div className="grid gap-4 md:grid-cols-2">
        <div className={`card space-y-2 ${paused ? "border-red-200" : daysLeft !== null && daysLeft <= 30 ? "border-amber-200" : ""}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">🪪 {t("pro.license.title")}</h2>
            {paused && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">{t("pro.license.pausedBadge")}</span>}
          </div>
          <dl className="grid grid-cols-2 gap-1 text-sm">
            <dt className="text-muted">{t("pro.license.kind")}</dt>
            <dd>{t(`pro.license.kinds.${agency.licenseKind}` as TKey)}</dd>
            <dt className="text-muted">{t("pro.license.number")}</dt>
            <dd>{agency.licenseNo}</dd>
            <dt className="text-muted">{t("pro.license.expires")}</dt>
            <dd>{agency.licenseExpiresAt ? formatDate(agency.licenseExpiresAt, lang) : t("pro.license.noExpiry")}</dd>
          </dl>
          {paused && agency.licenseExpiresAt && (
            <p className="rounded-xl bg-red-50 p-2 text-sm text-red-900">⏸ {t("pro.license.paused", { date: formatDate(agency.licenseExpiresAt, lang) })}</p>
          )}
          {!paused && daysLeft !== null && daysLeft <= 30 && (
            <p className="rounded-xl bg-amber-50 p-2 text-sm text-amber-900">⚠️ {t("pro.license.soon", { n: daysLeft })}</p>
          )}
          <p className="text-xs text-muted">{t("pro.license.ok")}</p>
        </div>

        <div className="card space-y-2">
          <h2 className="font-semibold">💶 {t("pro.commission.title")}</h2>
          {commissionFree ? (
            <>
              <p className="text-lg font-bold text-ok">{t("pro.commission.free", { date: formatDate(commissionFree, lang) })}</p>
              <p className="text-xs text-muted">{t("pro.commission.freeHint", { rate })}</p>
            </>
          ) : (
            <p className="text-lg font-bold">{t("pro.commission.rate", { rate })}</p>
          )}
          <p className="text-xs text-muted">{t("pro.commission.rateHint")}</p>
        </div>
      </div>

      <div className="card space-y-3">
        <div>
          <h2 className="font-semibold">📊 {t("pro.insights.title")}</h2>
          <p className="text-xs text-muted">{t("pro.insights.subtitle", { city: agency.city, min: insights.min })}</p>
        </div>
        {!insights.enough ? (
          <p className="text-sm text-muted">{t("pro.insights.tooSmall", { min: insights.min })}</p>
        ) : (
          <div className="grid gap-4 text-sm md:grid-cols-3">
            <div className="space-y-1">
              <div className="font-semibold">{t("pro.insights.interestsTitle")}</div>
              {insights.interests.length === 0 && <p className="text-muted">{t("pro.insights.tooSmall", { min: insights.min })}</p>}
              {insights.interests.map((x) => (
                <div key={x.cat}>
                  {t("pro.insights.interestRow", { cat: t(`common.cat.${x.cat}`), n: x.n })}{" "}
                  <span className={`text-xs ${x.has ? "text-ok" : "text-amber-800"}`}>
                    · {x.has ? t("pro.insights.youHave") : t("pro.insights.youMiss")}
                  </span>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <div className="font-semibold">{t("pro.insights.viewedTitle")}</div>
              {insights.viewed.length === 0 && <p className="text-muted">{t("pro.insights.viewedNone", { min: insights.min })}</p>}
              {insights.viewed.map((x) => (
                <div key={x.id}>{t("pro.insights.viewedRow", { title: x.title, opens: x.opens, bookings: x.bookings })}</div>
              ))}
            </div>
            <div className="space-y-1">
              <div className="font-semibold">{t("pro.insights.langsTitle")}</div>
              {insights.langs.length === 0 && <p className="text-muted">{t("pro.insights.langsNone", { min: insights.min })}</p>}
              {insights.langs.map((x) => (
                <div key={x.lang}>{t("pro.insights.langRow", { lang: t(`common.lang.${x.lang}` as TKey), n: x.n })}</div>
              ))}
            </div>
          </div>
        )}
        <p className="text-xs text-muted">🔒 {t("pro.insights.anon")} {t("pro.insights.full")}</p>
      </div>

      <ContactsForm phone={agency.phone ?? ""} website={agency.website ?? ""} instagram={agency.instagram ?? ""} />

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
