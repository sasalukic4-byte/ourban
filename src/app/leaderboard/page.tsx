import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { leaderboard } from "@/lib/queries";
import { areasFor } from "@/lib/cities";
import { getT } from "@/i18n/server";
import { Avatar } from "@/components/avatar";
import { FoundingBadge } from "@/components/ui";

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  const user = await requireUser();
  const { t } = await getT();
  const sp = await searchParams;
  const areas = areasFor(user.city);
  const area = typeof sp.area === "string" && areas.includes(sp.area) ? sp.area : undefined;
  const rows = await leaderboard(user.city, area, 20);

  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <header className="appear space-y-2">
        <h1 className="h1">{t("insider.lb.title", { city: user.city })}</h1>
        <p className="text-muted">{t("insider.lb.subtitle")}</p>
      </header>
      <section className="appear space-y-6">
      <div className="flex flex-wrap gap-1.5">
        <Link href="/leaderboard" className={`inline-flex min-h-11 items-center rounded-pill border px-4 text-sm ${!area ? "border-brand bg-brand-tint font-semibold text-on-brand-tint" : "border-line bg-raised text-ink"}`}>
          {t("insider.lb.allAreas")}
        </Link>
        {areas.map((a) => (
          <Link
            key={a}
            href={`/leaderboard?area=${encodeURIComponent(a)}`}
            className={`inline-flex min-h-11 items-center rounded-pill border px-4 text-sm ${area === a ? "border-brand bg-brand-tint font-semibold text-on-brand-tint" : "border-line bg-raised text-ink"}`}
          >
            {a}
          </Link>
        ))}
      </div>
      <div className="divide-y divide-line">
        {rows.length === 0 && <p className="py-5 text-sm text-muted">{t("insider.lb.empty")}</p>}
        {rows.map((r) => {
          const me = r.user.id === user.id;
          return (
            <div key={r.user.id} className={`flex items-center gap-4 py-4 ${me ? "-mx-4 rounded-md bg-brand-tint px-4" : ""}`}>
              <span className="tabular w-8 text-center text-lg font-bold">{r.rank}</span>
              <Avatar src={r.user.avatar} name={r.user.name} size={48} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 font-semibold">
                  {r.user.name}
                  {me && <span className="chip">{t("insider.lb.you")}</span>}
                  {r.user.foundingInsider && <FoundingBadge short />}
                </div>
                <div className="text-xs text-muted">
                  {r.user.neighborhood}
                  {!area && r.rank <= 3 && <span className="ml-2 rounded-pill bg-lime px-2 py-0.5 font-semibold text-on-lime">{t("insider.lb.top3")}</span>}
                </div>
              </div>
              <b className="tabular text-brand">{t("insider.lb.pts", { n: r.points })}</b>
            </div>
          );
        })}
      </div>
      </section>
    </div>
  );
}
