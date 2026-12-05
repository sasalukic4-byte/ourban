import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { catalog } from "@/lib/guided";
import { getT } from "@/i18n/server";
import { formatDateTime, formatDuration, formatEur } from "@/i18n/format";
import { CategoryChip, ForYouBadge, Languages, Stars } from "@/components/ui";
import type { TKey } from "@/i18n/dictionaries";
import { TourPhoto, firstPhoto } from "@/components/tour-photo";

/** Side-by-side comparison of up to 3 tours. Accepts ?ids=a,b,c or repeated ?ids=. */
export default async function ComparePage({ searchParams }: PageProps<"/guided/compare">) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const { t, lang } = await getT();
  const raw = (await searchParams).ids;
  const ids = (Array.isArray(raw) ? raw : (raw ?? "").split(",")).map((s) => s.trim()).filter(Boolean).slice(0, 3);
  const all = await catalog(user.city, user.profile);
  const tours = ids.map((id) => all.find((x) => x.id === id)).filter((x): x is (typeof all)[number] => !!x);

  return (
    <div className="space-y-10">
      <header className="appear space-y-3">
        <Link href="/guided" className="inline-flex min-h-11 items-center text-sm text-muted underline">{t("guided.backToCatalog")}</Link>
        <h1 className="h1">{t("guided.compareTitle")}</h1>
      </header>
      {tours.length < 2 ? (
        <p className="appear text-muted">{t("guided.compareEmpty")}</p>
      ) : (
        <div className="appear overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="w-36 py-3 pr-3" />
                {tours.map((tour) => (
                  <th key={tour.id} className="p-3 text-left align-top">
                    <TourPhoto src={firstPhoto(tour.photos, tour.agency.logo)} alt={tour.title} className="h-20 w-28" sizes="112px" />
                    <Link href={`/guided/${tour.id}`} className="h3 hover:underline">{tour.title}</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="[&_td]:border-t [&_td]:border-line [&_td]:p-3 [&_th]:border-t [&_th]:border-line [&_th]:py-3 [&_th]:pr-3 [&_th]:text-left [&_th]:font-medium [&_th]:text-muted">
              <tr>
                <th>{t("guided.compareRows.match")}</th>
                {tours.map((x) => <td key={x.id}><ForYouBadge pct={x.match} /></td>)}
              </tr>
              <tr>
                <th>{t("guided.compareRows.price")}</th>
                {tours.map((x) => <td key={x.id} className="font-bold">{formatEur(x.price)}{t("common.perPerson")}</td>)}
              </tr>
              <tr>
                <th>{t("guided.compareRows.duration")}</th>
                {tours.map((x) => <td key={x.id}>{formatDuration(x.durationMinutes, lang)}</td>)}
              </tr>
              <tr>
                <th>{t("guided.compareRows.rating")}</th>
                {tours.map((x) => <td key={x.id}><Stars avg={x.rating} count={x.reviewCount} /></td>)}
              </tr>
              <tr>
                <th>{t("guided.compareRows.category")}</th>
                {tours.map((x) => <td key={x.id}><CategoryChip category={x.category} /></td>)}
              </tr>
              <tr>
                <th>{t("guided.compareRows.languages")}</th>
                {tours.map((x) => <td key={x.id}><Languages value={x.languages} /></td>)}
              </tr>
              <tr>
                <th>{t("guided.compareRows.nextSlot")}</th>
                {tours.map((x) => <td key={x.id}>{x.freeSlots[0] ? formatDateTime(x.freeSlots[0].startsAt, lang) : t("guided.noSlots")}</td>)}
              </tr>
              <tr>
                <th>{t("guided.compareRows.guide")}</th>
                {tours.map((x) => <td key={x.id}>{x.agency.logo} {x.agency.name}</td>)}
              </tr>
              <tr>
                <th>{t("guided.compareRows.badges")}</th>
                {tours.map((x) => (
                  <td key={x.id} className="text-xs">
                    {x.badges.map((b) => t(`common.badge.${b}` as TKey)).join(" · ")}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
