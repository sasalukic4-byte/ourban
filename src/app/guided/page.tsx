import Link from "next/link";
import { after } from "next/server";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { catalog, type CatalogFilters } from "@/lib/guided";
import { DIMENSIONS, LANGUAGES, type Dimension } from "@/lib/matching";
import type { DurationBucket } from "@/lib/catalog";
import { bookingQuote, hasPass } from "@/lib/pass";
import { getT } from "@/i18n/server";
import { formatDateTime, formatDuration, formatEur } from "@/i18n/format";
import { CityPicker } from "@/components/city-picker";
import { ForYouBadge, Languages, Stars, StatusIcon } from "@/components/ui";
import type { TKey } from "@/i18n/dictionaries";
import { toggleSaveTourId } from "../actions/favorite";
import { TourPhoto, firstPhoto } from "@/components/tour-photo";
import { MobileCollapse } from "@/components/mobile-collapse";

const DAY = 86_400_000;

/** Whole calendar days from today to the slot (0 = today). */
function daysUntil(d: Date, now: Date) {
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const b = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((b - a) / DAY);
}

const DURATIONS: DurationBucket[] = ["short", "half", "full", "multi"];
const SORTS = ["recommended", "price", "rating"] as const;

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

export default async function GuidedPage({ searchParams }: PageProps<"/guided">) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const { t, lang } = await getT();
  const sp = await searchParams;

  const category = first(sp.category);
  const duration = first(sp.duration);
  const language = first(sp.language);
  const sort = first(sp.sort);
  const date = first(sp.date);
  const maxPrice = Number(first(sp.maxPrice));
  const filters: CatalogFilters = {
    category: (DIMENSIONS as readonly string[]).includes(category ?? "") ? (category as Dimension) : undefined,
    duration: (DURATIONS as string[]).includes(duration ?? "") ? (duration as DurationBucket) : undefined,
    language: (LANGUAGES as readonly string[]).includes(language ?? "") ? language : undefined,
    sort: (SORTS as readonly string[]).includes(sort ?? "") ? (sort as CatalogFilters["sort"]) : "recommended",
    date: /^\d{4}-\d{2}-\d{2}$/.test(date ?? "") ? date : undefined,
    maxPrice: Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : undefined,
  };

  const tours = await catalog(user.city, user.profile, filters);
  const pass = hasPass(user);
  const savedIds =
    user.role === "EXPLORER"
      ? new Set((await db.savedTour.findMany({ where: { userId: user.id }, select: { tourId: true } })).map((x) => x.tourId))
      : new Set<string>();
  const now = new Date();

  // Catalog impressions for the Pro Guide dashboard, counted after the response is sent.
  const shownIds = tours.map((x) => x.id);
  if (shownIds.length > 0) {
    after(async () => {
      await db.tour.updateMany({ where: { id: { in: shownIds } }, data: { views: { increment: 1 } } });
    });
  }

  return (
    <div className="space-y-12">
      <header className="appear flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="h1">{t("guided.title", { city: user.city })}</h1>
          <p className="text-muted">{t("guided.subtitle")}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {user.role === "EXPLORER" && <CityPicker current={user.city} />}
          {user.role === "EXPLORER" && (
            <Link href="/bookings" className="text-sm text-muted underline">{t("guided.bookings.title")}</Link>
          )}
          {user.role === "EXPLORER" && (
            <Link href="/guided/favorite" className="text-sm font-medium text-brand underline">
              {t("guided.save.link", { n: savedIds.size })}
            </Link>
          )}
        </div>
      </header>

      <div className="appear">
      <MobileCollapse label={t("guided.filters.toggle")} defaultOpen={!!(filters.category || filters.duration || filters.language || filters.date || filters.maxPrice || filters.sort !== "recommended")}>
      <form method="get" className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div>
          <label className="label" htmlFor="date">{t("guided.filters.date")}</label>
          <input id="date" name="date" type="date" defaultValue={filters.date ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="maxPrice">{t("guided.filters.maxPrice")}</label>
          <input id="maxPrice" name="maxPrice" type="number" min={1} defaultValue={filters.maxPrice ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="duration">{t("guided.filters.duration")}</label>
          <select id="duration" name="duration" defaultValue={filters.duration ?? ""} className="input">
            <option value="">{t("guided.filters.any")}</option>
            {DURATIONS.map((d) => (
              <option key={d} value={d}>{t(`guided.durations.${d}`)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="category">{t("guided.filters.category")}</label>
          <select id="category" name="category" defaultValue={filters.category ?? ""} className="input">
            <option value="">{t("guided.filters.any")}</option>
            {DIMENSIONS.map((d) => (
              <option key={d} value={d}>{t(`common.cat.${d}`)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="language">{t("guided.filters.language")}</label>
          <select id="language" name="language" defaultValue={filters.language ?? ""} className="input">
            <option value="">{t("guided.filters.any")}</option>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>{t(`common.lang.${l}`)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="sort">{t("guided.filters.sort")}</label>
          <select id="sort" name="sort" defaultValue={filters.sort} className="input">
            {SORTS.map((s) => (
              <option key={s} value={s}>{t(`guided.sorts.${s}`)}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-3 lg:col-span-6">
          <button className="btn-primary">{t("guided.filters.apply")}</button>
          <Link href="/guided" className="text-sm text-muted underline">{t("guided.filters.reset")}</Link>
          <span className="text-xs text-muted">{t("guided.sortHint")}</span>
        </div>
      </form>
      </MobileCollapse>
      </div>

      <form action="/guided/compare" method="get" className="appear space-y-3 border-t border-line pt-8">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">{t("guided.count", { n: tours.length })}</span>
          {tours.length > 1 && <button className="btn-secondary h-11!">{t("guided.compareButton")}</button>}
        </div>
        {tours.length === 0 && <p className="text-muted">{t("guided.empty")}</p>}
        {tours.map((tour) => {
          const next = tour.freeSlots[0];
          const inDays = next ? daysUntil(next.startsAt, now) : null;
          const saved = savedIds.has(tour.id);
          return (
            <div key={tour.id} className="card flex flex-col gap-5 p-6 hover:bg-brand-tint sm:flex-row">
              <Link href={`/guided/${tour.id}`} className="shrink-0">
                <TourPhoto src={firstPhoto(tour.photos, tour.agency.logo)} alt={tour.title} className="h-40 w-full sm:h-28 sm:w-40" sizes="(min-width: 640px) 160px, 100vw" />
              </Link>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="h3"><Link href={`/guided/${tour.id}`} className="hover:underline">{tour.title}</Link></h3>
                  <ForYouBadge pct={tour.match} />
                </div>
                <div className="text-sm text-muted">
                  {tour.agency.logo} {tour.agency.name} · {formatDuration(tour.durationMinutes, lang)} · <Stars avg={tour.rating} count={tour.reviewCount} />
                </div>
                <div className="flex flex-wrap gap-1">
                  {tour.badges.map((b) => (
                    <span
                      key={b}
                      className={b === "licensed" ? "inline-flex items-center gap-1 rounded-pill bg-success px-2.5 py-1 text-xs leading-4 font-semibold text-white" : "chip"}
                    >
                      {b === "licensed" ? <StatusIcon name="check" size={13} /> : "★ "}
                      {t(`common.badge.${b}` as TKey)}
                    </span>
                  ))}
                  {tour._count.recommendations > 0 && (
                    <span className="chip">{t("guided.recommendations", { n: tour._count.recommendations })}</span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                  <Languages value={tour.languages} />
                  {next ? (
                    <span className="tabular font-medium text-ink">
                      {t("guided.nextSlot", { date: formatDateTime(next.startsAt, lang) })} (
                      {inDays === 0 ? t("guided.nextSlotToday") : t("guided.nextSlotIn", { n: inDays ?? 0 })})
                    </span>
                  ) : (
                    <span>{t("guided.noSlots")}</span>
                  )}
                  {next && tour.freeSlots.length <= 2 && <span>{t("guided.rareSlots")}</span>}
                </div>
              </div>
              <div className="flex flex-row items-center justify-between gap-2 sm:flex-col sm:items-end">
                <div className="text-right">
                  <div className="tabular font-display text-2xl font-bold">
                    {formatEur(tour.price)}
                    <span className="text-xs font-normal text-muted">{t("common.perPerson")}</span>
                  </div>
                  {pass ? (
                    <div className="tabular mt-1 inline-block rounded-pill bg-lime px-2.5 py-1 text-xs font-semibold text-on-lime">{t("guided.passPrice", { price: formatEur(bookingQuote(tour.price, 1, 0, true).total) })}</div>
                  ) : null}
                </div>
                {user.role === "EXPLORER" && (
                  // Inside the compare GET form, so the heart posts with formAction (forms cannot be nested)
                  <button
                    formAction={toggleSaveTourId.bind(null, tour.id)}
                    aria-pressed={saved}
                    className={`min-h-11 rounded-pill px-3 py-1 text-sm font-semibold ${saved ? "bg-brand text-on-brand" : "bg-surface text-ink"}`}
                  >
                    {saved ? t("guided.save.saved") : t("guided.save.save")}
                  </button>
                )}
                <label className="flex min-h-11 cursor-pointer items-center gap-1 text-xs text-muted">
                  <input type="checkbox" name="ids" value={tour.id} /> {t("guided.compareSelect")}
                </label>
              </div>
            </div>
          );
        })}
      </form>
    </div>
  );
}
