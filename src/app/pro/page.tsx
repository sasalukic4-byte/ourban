import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { listingQuality } from "@/lib/catalog";
import { getT } from "@/i18n/server";
import { formatDate, formatDuration, formatEur } from "@/i18n/format";
import type { TKey } from "@/i18n/dictionaries";
import { CategoryChip, Notice, Stars, StatusIcon } from "@/components/ui";
import { agencyOf, LicenseBanner, qualityText } from "./shared";
import { ContactsForm } from "./contacts-form";
import { freeInsights } from "./insights";
import { TourPhoto, firstPhoto } from "@/components/tour-photo";

const DAY = 86_400_000;

function now() {
  return new Date();
}

export default async function ProDashboard() {
  const user = await requireUser("PRO_GUIDE");
  const { t, lang } = await getT();
  const agency = await agencyOf(user);
  if (!agency) return <p className="appear text-muted">{t("pro.noAgency")}</p>;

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
    <div className="space-y-12">
      <header className="appear space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-3xl" aria-hidden>{agency.logo}</span>
          <h1 className="h1">{agency.name}</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/pro/bookings" className="btn-ghost">{t("pro.bookings.title")}</Link>
          <Link href="/pro/tours/new" className="btn-primary">{t("pro.newTour")}</Link>
        </div>
      </div>
      <LicenseBanner t={t} status={agency.status} license={agency.licenseNo} />
      </header>

      <div className="appear grid gap-10 md:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="h2">{t("pro.license.title")}</h2>
            {paused && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-error px-2.5 py-1 text-xs leading-4 font-semibold text-white">
                <StatusIcon name="x" size={13} />
                {t("pro.license.pausedBadge")}
              </span>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted">{t("pro.license.kind")}</dt>
            <dd>{t(`pro.license.kinds.${agency.licenseKind}` as TKey)}</dd>
            <dt className="text-muted">{t("pro.license.number")}</dt>
            <dd>{agency.licenseNo}</dd>
            <dt className="text-muted">{t("pro.license.expires")}</dt>
            <dd>{agency.licenseExpiresAt ? formatDate(agency.licenseExpiresAt, lang) : t("pro.license.noExpiry")}</dd>
          </dl>
          {paused && agency.licenseExpiresAt && (
            <Notice tone="danger">{t("pro.license.paused", { date: formatDate(agency.licenseExpiresAt, lang) })}</Notice>
          )}
          {!paused && daysLeft !== null && daysLeft <= 30 && (
            <Notice tone="warn">{t("pro.license.soon", { n: daysLeft })}</Notice>
          )}
          <p className="text-xs text-muted">{t("pro.license.ok")}</p>
        </section>

        <section className="space-y-3">
          <h2 className="h2">{t("pro.commission.title")}</h2>
          {commissionFree ? (
            <>
              <p className="inline-block rounded-pill bg-lime px-3 py-1 text-lg font-bold text-on-lime">{t("pro.commission.free", { date: formatDate(commissionFree, lang) })}</p>
              <p className="text-xs text-muted">{t("pro.commission.freeHint", { rate })}</p>
            </>
          ) : (
            <p className="font-display text-3xl font-bold tabular">{t("pro.commission.rate", { rate })}</p>
          )}
          <p className="text-xs text-muted">{t("pro.commission.rateHint")}</p>
        </section>
      </div>

      <section className="appear space-y-4 border-t border-line pt-8">
        <div className="space-y-1">
          <h2 className="h2">{t("pro.insights.title")}</h2>
          <p className="text-sm text-muted">{t("pro.insights.subtitle", { city: agency.city, min: insights.min })}</p>
        </div>
        {!insights.enough ? (
          <p className="text-sm text-muted">{t("pro.insights.tooSmall", { min: insights.min })}</p>
        ) : (
          <div className="grid gap-8 text-sm md:grid-cols-3">
            <div className="space-y-1">
              <div className="font-semibold">{t("pro.insights.interestsTitle")}</div>
              {insights.interests.length === 0 && <p className="text-muted">{t("pro.insights.tooSmall", { min: insights.min })}</p>}
              {insights.interests.map((x) => (
                <div key={x.cat}>
                  {t("pro.insights.interestRow", { cat: t(`common.cat.${x.cat}`), n: x.n })}{" "}
                  <span className={`text-xs ${x.has ? "text-muted" : "font-semibold text-ink"}`}>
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
        <p className="text-xs text-muted">{t("pro.insights.full")}</p>
      </section>

      <ContactsForm phone={agency.phone ?? ""} website={agency.website ?? ""} instagram={agency.instagram ?? ""} />

      <section className="appear space-y-4 border-t border-line pt-8">
      {tours.length === 0 && <p className="text-muted">{t("pro.noTours")}</p>}
      <div className="space-y-3">
        {tours.map((tour) => {
          const q = listingQuality({ ...tour, slotCount: tour.slots.length });
          const bookings = tour._count.bookings;
          const conversion = tour.views > 0 ? ((100 * bookings) / tour.views).toFixed(1) : "0";
          return (
            <div key={tour.id} className="card space-y-5 p-6">
              <div className="flex flex-wrap items-center gap-2">
                <TourPhoto src={firstPhoto(tour.photos, agency.logo)} alt={tour.title} className="h-10 w-10" sizes="40px" />
                <h3 className="h3">{tour.title}</h3>
                <CategoryChip category={tour.category} />
                {!tour.active && <span className="chip">{t("pro.inactive")}</span>}
                <span className="ml-auto text-sm text-muted">
                  <span className="tabular">{formatEur(tour.price)}</span>
                  {t("common.perPerson")} · {formatDuration(tour.durationMinutes, lang)}
                </span>
                <Link href={`/pro/tours/${tour.id}`} className="btn-secondary h-11!">{t("pro.edit")}</Link>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                {[
                  { k: t("pro.stats.views"), v: tour.views },
                  { k: t("pro.stats.opens"), v: tour.opens },
                  { k: t("pro.stats.bookings"), v: bookings },
                  { k: t("pro.stats.conversion"), v: `${conversion}%` },
                ].map((s) => (
                  <div key={s.k}>
                    <div className="tabular font-display text-3xl font-bold">{s.v}</div>
                    <div className="text-sm text-muted">{s.k}</div>
                  </div>
                ))}
                <div>
                  <div className="flex h-9 items-center"><Stars avg={tour.rating} count={tour.reviewCount} /></div>
                  <div className="text-sm text-muted">{t("pro.stats.rating")}</div>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold">{t("pro.stats.quality")}: {qualityText(t, q)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-line">
                  <div className="h-full bg-brand" style={{ width: `${q.pct}%` }} />
                </div>
                {q.pct < 100 && <p className="text-xs text-muted">{t("pro.qualityHint")}</p>}
              </div>
            </div>
          );
        })}
      </div>
      </section>
    </div>
  );
}
