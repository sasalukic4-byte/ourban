import "server-only";
import Link from "next/link";
import { db } from "@/lib/db";
import { LEVELS, RECIPROCITY_MIN_HOSTED, type LevelId } from "@/lib/rules";
import type { getT } from "@/i18n/server";

type T = Awaited<ReturnType<typeof getT>>["t"];

/** Distinct Wanderers this Ourbanite hosted (completed meetups). Drives travel priority. */
export async function hostedGuests(userId: string) {
  const rows = await db.meetup.findMany({ where: { insiderId: userId, status: "COMPLETED" }, select: { explorerId: true }, distinct: ["explorerId"] });
  return rows.length;
}

/** First block of the rewards screen: reciprocity ("ugosti, pa tebe ugoste"), hosted count and priority status. */
export function ExchangeCard({ hosted, t, compact = false }: { hosted: number; t: T; compact?: boolean }) {
  const left = Math.max(0, RECIPROCITY_MIN_HOSTED - hosted);
  return (
    <section className="card space-y-2 border-brand bg-brand-soft">
      <h2 className={compact ? "font-semibold" : "h2"}>🔁 {t("insider.exchange.title")}</h2>
      <p className="text-sm">{t("insider.exchange.text")}</p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="chip">{t("insider.exchange.hosted", { n: hosted })}</span>
        <span className={`chip ${left === 0 ? "border-ok text-ok" : ""}`}>
          {left === 0 ? `✔ ${t("insider.exchange.priorityOn")}` : t("insider.exchange.priorityOff", { n: left })}
        </span>
      </div>
      {compact && (
        <Link href="/insider/points" className="text-xs text-brand underline">
          {t("insider.dash.rewardsLink")}
        </Link>
      )}
    </section>
  );
}

const rank = (id: LevelId) => LEVELS.findIndex((l) => l.id === id);

/** Second block: rewards OURBAN delivers itself (no agency needed). */
export function OurRewards({ levelId, held, t }: { levelId: LevelId; held: number; t: T }) {
  const items: { key: "coffee" | "passes" | "tours" | "cert" | "meetup"; ok: boolean }[] = [
    { key: "coffee", ok: held >= 1 },
    { key: "passes", ok: rank(levelId) >= rank("trusted") },
    { key: "tours", ok: rank(levelId) >= rank("trusted") },
    { key: "cert", ok: true },
    { key: "meetup", ok: true },
  ];
  return (
    <section className="card space-y-2">
      <div>
        <h2 className="h2">🎁 {t("insider.ours.title")}</h2>
        <p className="text-sm text-muted">{t("insider.ours.hint")}</p>
      </div>
      <ul className="space-y-1 text-sm">
        {items.map((i) => (
          <li key={i.key} className="flex items-start justify-between gap-3 border-b border-line py-1 last:border-0">
            <span>{t(`insider.ours.${i.key}`)}</span>
            <span className={`whitespace-nowrap text-xs ${i.ok ? "font-semibold text-ok" : "text-muted"}`}>
              {i.ok ? `✔ ${t("insider.ours.unlocked")}` : t("insider.ours.locked")}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
