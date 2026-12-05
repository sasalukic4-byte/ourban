import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DIMENSIONS, parseProfile, parseTags, tourMatch } from "@/lib/matching";
import { hasPass } from "@/lib/pass";
import { POINTS } from "@/lib/rules";
import { getT } from "@/i18n/server";
import { formatDateTime, formatDuration, formatEur } from "@/i18n/format";
import { CategoryChip, ForYouBadge, Languages, Stars, StatusIcon } from "@/components/ui";
import { recommendTour } from "../../actions/guided";
import { toggleSaveTour } from "../../actions/favorite";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/booking-rules";
import { visibleTourWhere } from "@/lib/guided";
import { BookingForm } from "./booking-form";
import { FormOk } from "@/components/form-message";
import { TourPhoto } from "@/components/tour-photo";
import { photoCredit } from "@/lib/tour-credits";

function now() {
  return new Date();
}

export default async function TourPage({ params, searchParams }: PageProps<"/guided/[id]">) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const { t, lang } = await getT();
  const { id } = await params;
  const sp = await searchParams;
  const ref = typeof sp.ref === "string" ? sp.ref : undefined;

  // Hidden when the agency is not approved or its license has expired (tours pause automatically)
  const tour = await db.tour.findFirst({
    where: { id, ...visibleTourWhere() },
    include: {
      agency: { select: { name: true, logo: true, status: true, licenseNo: true, licenseKind: true, description: true } },
      reviews: { orderBy: { createdAt: "desc" }, take: 20 },
      slots: {
        where: { startsAt: { gt: now() } },
        orderBy: { startsAt: "asc" },
        include: { bookings: { where: { status: { in: [...ACTIVE_BOOKING_STATUSES] } }, select: { groupSize: true } } },
      },
      _count: { select: { recommendations: true } },
    },
  });
  if (!tour) notFound();

  after(async () => {
    await db.tour.update({ where: { id: tour.id }, data: { opens: { increment: 1 } } });
  });

  const slots = tour.slots
    .map((s) => ({ id: s.id, startsAt: s.startsAt, free: s.capacity - s.bookings.reduce((n, b) => n + b.groupSize, 0) }))
    .filter((s) => s.free > 0);
  const tags = parseTags(tour.tags);
  const match = tourMatch(parseProfile(user.profile), tour.tags);
  const description = lang === "en" && tour.descriptionEn ? tour.descriptionEn : tour.description;

  let refInsider: { name: string } | null = null;
  if (ref && user.role === "EXPLORER") {
    refInsider = await db.user.findFirst({ where: { id: ref, role: "INSIDER" }, select: { name: true } });
  }
  const recommended =
    user.role === "INSIDER" &&
    (await db.tourRecommendation.count({ where: { insiderId: user.id, tourId: tour.id } })) > 0;
  const saved =
    user.role === "EXPLORER" &&
    (await db.savedTour.findUnique({ where: { userId_tourId: { userId: user.id, tourId: tour.id } }, select: { id: true } })) !== null;
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host") ?? "localhost:3000"}`;

  return (
    <div className="space-y-8">
      <Link href="/guided" className="inline-flex min-h-11 items-center text-sm text-muted underline">{t("guided.backToCatalog")}</Link>
      <div className="grid gap-12 md:grid-cols-3">
        <div className="space-y-10 md:col-span-2">
          <header className="appear space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="h1">{tour.title}</h1>
            <ForYouBadge pct={match} />
            {user.role === "EXPLORER" && (
              <form action={toggleSaveTour}>
                <input type="hidden" name="tourId" value={tour.id} />
                <button className={`chip min-h-11 px-3 text-sm ${saved ? "border-brand bg-brand text-on-brand" : "bg-raised"}`} aria-pressed={saved}>
                  {saved ? t("guided.save.saved") : t("guided.save.save")}
                </button>
              </form>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
            <CategoryChip category={tour.category} />
            <span>{formatDuration(tour.durationMinutes, lang)}</span>
            <Stars avg={tour.rating} count={tour.reviewCount} />
            <span>{t("guided.detail.maxGroup", { n: tour.maxGroup })}</span>
          </div>
          {refInsider && <p className="chip">{t("guided.detail.refNote")}</p>}

          {/* Gallery: the first photo large, the rest as a row; free photos carry their credit. */}
          {(() => {
            const photos = (tour.photos ? tour.photos.split(",") : [tour.agency.logo]).map((p) => p.trim()).filter(Boolean);
            const credits = photos.map(photoCredit).filter((c): c is NonNullable<typeof c> => !!c);
            return (
              <div className="space-y-2">
                <TourPhoto src={photos[0]} alt={tour.title} className="aspect-[16/9] w-full text-6xl" rounded="rounded-lg" sizes="(min-width: 1024px) 640px, 100vw" priority />
                {photos.length > 1 && (
                  <div className="grid grid-cols-3 gap-2">
                    {photos.slice(1, 4).map((p, i) => (
                      <TourPhoto key={i} src={p} alt={`${tour.title} ${i + 2}`} className="aspect-[4/3] w-full" sizes="220px" />
                    ))}
                  </div>
                )}
                {credits.length > 0 && (
                  <p className="text-xs text-muted">
                    {t("guided.detail.photoCredit")}{" "}
                    {credits.map((c, i) => (
                      <span key={c.source}>
                        {i > 0 && " · "}
                        <a href={c.source} target="_blank" rel="noreferrer" className="underline">{c.author || "Wikimedia Commons"}</a>, {c.license}
                      </span>
                    ))}
                  </p>
                )}
              </div>
            );
          })()}
          </header>

          <section className="appear">
            <p className="whitespace-pre-line leading-relaxed">{description}</p>
          </section>

          <section className="appear space-y-3 border-t border-line pt-8">
            <h2 className="h2">{t("guided.detail.tags")}</h2>
            <div className="flex flex-wrap gap-2">
              {DIMENSIONS.filter((d) => tags[d] > 0).map((d) => (
                <span key={d} className="chip">
                  {t(`common.cat.${d}`)} {"●".repeat(tags[d])}
                </span>
              ))}
            </div>
            <div className="text-sm">
              <span className="font-semibold">{t("guided.detail.languages")}: </span>
              <Languages value={tour.languages} />
            </div>
          </section>

          <section className="appear flex items-start gap-4 border-t border-line pt-8">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-3xl" aria-hidden>{tour.agency.logo}</div>
            <div className="space-y-1">
              <div className="text-xs text-muted">{t("guided.detail.by")}</div>
              <h2 className="h3">{tour.agency.name}</h2>
              <div className="flex items-start gap-1.5 text-xs text-ink">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-pill bg-success text-white">
                  <StatusIcon name="check" size={12} />
                </span>
                <span>
                {t(`guided.detail.licenseKind.${tour.agency.licenseKind as "ORGANIZER" | "INTERMEDIARY" | "GUIDE"}`)}, {tour.agency.licenseNo},{" "}
                {t("guided.detail.licensedNote")}
                </span>
              </div>
              {tour.agency.description && <p className="text-sm text-muted">{tour.agency.description}</p>}
            </div>
          </section>

          <section className="appear space-y-4 border-t border-line pt-8">
            <div className="flex items-center justify-between gap-2">
              <h2 className="h2">{t("guided.reviews.title")}</h2>
              <Stars avg={tour.rating} count={tour.reviewCount} />
            </div>
            {tour.reviews.length === 0 && <p className="text-sm text-muted">{t("guided.reviews.empty")}</p>}
            <ul className="divide-y divide-line">
              {tour.reviews.map((r) => (
                <li key={r.id} className="space-y-1 py-4 first:pt-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold">{r.authorName}</span>
                    {r.country && <span className="text-muted">· {r.country}</span>}
                    <span className="text-ink">{"★".repeat(r.rating)}</span>
                    {r.source === "AGENCY" ? (
                      <span className="chip">{t("guided.reviews.agency")}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-pill bg-verified px-2.5 py-1 text-xs leading-4 font-semibold text-white">
                        <StatusIcon name="shield" size={13} />
                        {t("guided.reviews.app")}
                      </span>
                    )}
                  </div>
                  <p className="text-sm">{r.text}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="appear space-y-10">
          <section className="space-y-3">
            <div className="tabular font-display text-3xl font-bold">
              {formatEur(tour.price)}
              <span className="text-sm font-normal text-muted">{t("common.perPerson")}</span>
            </div>
            <h2 className="h3">{t("guided.detail.slots")}</h2>
            <ul className="divide-y divide-line text-sm">
              {slots.slice(0, 6).map((s) => (
                <li key={s.id} className="flex justify-between gap-2 py-2">
                  <span className="tabular">{formatDateTime(s.startsAt, lang)}</span>
                  <span className="text-muted">{t("guided.detail.seatsFree", { n: s.free })}</span>
                </li>
              ))}
              {slots.length === 0 && <li className="text-muted">{t("guided.noSlots")}</li>}
            </ul>
          </section>

          {user.role === "EXPLORER" ? (
            <BookingForm
              tourId={tour.id}
              price={tour.price}
              maxGroup={tour.maxGroup}
              withPass={hasPass(user)}
              refId={refInsider ? ref : undefined}
              slots={slots.map((s) => ({ id: s.id, label: formatDateTime(s.startsAt, lang), free: s.free }))}
            />
          ) : (
            <section className="space-y-3 border-t border-line pt-8">
              <h2 className="h2">{t("guided.recommend.title")}</h2>
              <p className="text-xs text-muted">{t("guided.recommendations", { n: tour._count.recommendations })}</p>
              {recommended ? (
                <>
                  <FormOk>{t("guided.recommend.done")}</FormOk>
                  <p className="text-xs text-muted">{t("guided.recommend.shareLink", { n: POINTS.tourReferral })}</p>
                  <input readOnly className="input text-xs" value={`${origin}/guided/${tour.id}?ref=${user.id}`} />
                </>
              ) : (
                <form action={recommendTour}>
                  <input type="hidden" name="tourId" value={tour.id} />
                  <button className="btn-primary w-full">{t("guided.recommend.button")}</button>
                </form>
              )}
            </section>
          )}
          <section className="space-y-3 border-t border-line pt-8">
            <h2 className="h3">{t("guided.guarantee.title")}</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
              <li>{t("guided.guarantee.free")}</li>
              <li>{t("guided.guarantee.refund")}</li>
              <li>{t("guided.guarantee.escrow")}</li>
              <li>{t("guided.guarantee.badDay")}</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
