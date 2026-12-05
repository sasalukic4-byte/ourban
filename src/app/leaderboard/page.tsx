import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { leaderboard } from "@/lib/queries";
import { areasFor } from "@/lib/cities";
import { getT } from "@/i18n/server";
import { FoundingBadge } from "@/components/ui";

const MEDAL = ["🥇", "🥈", "🥉"];

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  const user = await requireUser();
  const { t } = await getT();
  const sp = await searchParams;
  const areas = areasFor(user.city);
  const area = typeof sp.area === "string" && areas.includes(sp.area) ? sp.area : undefined;
  const rows = await leaderboard(user.city, area, 20);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="h1">{t("insider.lb.title", { city: user.city })}</h1>
        <p className="text-muted">{t("insider.lb.subtitle")}</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Link href="/leaderboard" className={`rounded-full border px-3 py-1 text-sm ${!area ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}>
          {t("insider.lb.allAreas")}
        </Link>
        {areas.map((a) => (
          <Link
            key={a}
            href={`/leaderboard?area=${encodeURIComponent(a)}`}
            className={`rounded-full border px-3 py-1 text-sm ${area === a ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}
          >
            {a}
          </Link>
        ))}
      </div>
      <div className="card divide-y divide-line p-0">
        {rows.length === 0 && <p className="p-5 text-sm text-muted">{t("insider.lb.empty")}</p>}
        {rows.map((r) => {
          const me = r.user.id === user.id;
          return (
            <div key={r.user.id} className={`flex items-center gap-3 px-5 py-3 ${me ? "bg-brand-soft" : ""}`}>
              <span className="w-8 text-center text-lg font-bold">{MEDAL[r.rank - 1] ?? r.rank}</span>
              <span className="text-2xl">{r.user.avatar}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 font-semibold">
                  {r.user.name}
                  {me && <span className="chip">{t("insider.lb.you")}</span>}
                  {r.user.foundingInsider && <FoundingBadge short />}
                </div>
                <div className="text-xs text-muted">
                  {r.user.neighborhood}
                  {!area && r.rank <= 3 && <span className="ml-2 font-semibold text-ok">{t("insider.lb.top3")}</span>}
                </div>
              </div>
              <b className="text-brand">{t("insider.lb.pts", { n: r.points })}</b>
            </div>
          );
        })}
      </div>
    </div>
  );
}
