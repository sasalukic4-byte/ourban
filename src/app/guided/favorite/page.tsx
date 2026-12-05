import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasPass } from "@/lib/pass";
import { reviewSummary } from "@/lib/favorite";
import { getT } from "@/i18n/server";
import { formatDuration, formatEur } from "@/i18n/format";
import { toggleSaveTour } from "../../actions/favorite";
import { FavoritePicker } from "./picker";
import { TourPhoto, firstPhoto } from "@/components/tour-photo";

export default async function FavoritePage() {
  const user = await requireUser("EXPLORER");
  const { t, lang } = await getT();
  const pass = hasPass(user);
  const saved = await db.savedTour.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      tour: {
        select: {
          id: true,
          title: true,
          photos: true,
          price: true,
          durationMinutes: true,
          agency: { select: { logo: true, name: true } },
          reviews: { select: { rating: true, text: true } },
        },
      },
    },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-12">
      <header className="appear space-y-3">
        <Link href="/guided" className="inline-flex min-h-11 items-center text-sm text-muted underline">{t("guided.backToCatalog")}</Link>
        <h1 className="h1">{t("guided.favorite.title")}</h1>
        <p className="text-muted">{t("guided.favorite.subtitle")}</p>
      </header>

      {saved.length === 0 && <p className="appear text-muted">{t("guided.favorite.empty")}</p>}

      <ul className="appear divide-y divide-line">
        {saved.map(({ tour }) => {
          const s = reviewSummary(tour.reviews);
          return (
            <li key={tour.id} className="flex items-start gap-4 py-5 first:pt-0">
              <TourPhoto src={firstPhoto(tour.photos, tour.agency.logo)} alt={tour.title} className="h-14 w-14" sizes="56px" />
              <div className="min-w-0 flex-1 space-y-1">
                <Link href={`/guided/${tour.id}`} className="h3 hover:underline">{tour.title}</Link>
                <div className="text-sm text-muted">
                  {tour.agency.name} · {formatDuration(tour.durationMinutes, lang)} · {formatEur(tour.price)}
                </div>
                {/* Free for everyone: a short review summary per tour */}
                <div className="text-sm">
                  <span className="text-muted">{t("guided.favorite.summaryTitle")}: </span>
                  {s.count === 0 ? (
                    t("guided.favorite.noReviews")
                  ) : (
                    <>
                      {t("guided.favorite.summary", { avg: s.avg ?? 0, n: s.count })}
                      {s.themes.length > 0 && <> · {s.themes.map((th) => t(`guided.favorite.themes.${th}`)).join(", ")}</>}
                    </>
                  )}
                </div>
              </div>
              <form action={toggleSaveTour}>
                <input type="hidden" name="tourId" value={tour.id} />
                <button className="min-h-11 text-sm text-muted underline">{t("guided.favorite.remove")}</button>
              </form>
            </li>
          );
        })}
      </ul>

      {saved.length > 0 &&
        (pass ? (
          <FavoritePicker tours={saved.map(({ tour }) => ({ id: tour.id, title: tour.title }))} />
        ) : (
          <div className="appear space-y-3 border-t border-line pt-8">
            <p>{t("guided.favorite.upsell")}</p>
            <Link href="/pass" className="btn-primary">{t("guided.favorite.upsellButton")}</Link>
          </div>
        ))}
    </div>
  );
}
