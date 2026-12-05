import "server-only";
import Link from "next/link";
import { db } from "@/lib/db";
import { LEVELS, RECIPROCITY_MIN_HOSTED, type LevelId } from "@/lib/rules";
import type { getT } from "@/i18n/server";
import { StatusIcon } from "@/components/ui";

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
    <section className="space-y-3">
      <h2 className={compact ? "h3" : "h2"}>{t("insider.exchange.title")}</h2>
      <p className="text-sm text-muted">{t("insider.exchange.text")}</p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="chip">{t("insider.exchange.hosted", { n: hosted })}</span>
        {left === 0 ? (
          <span className="inline-flex items-center gap-1 rounded-pill bg-success px-2.5 py-1 text-xs leading-4 font-semibold text-white">
            <StatusIcon name="check" size={13} />
            {t("insider.exchange.priorityOn")}
          </span>
        ) : (
          <span className="chip">{t("insider.exchange.priorityOff", { n: left })}</span>
        )}
      </div>
      {compact && (
        <Link href="/insider/points" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline">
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
    <section className="space-y-4">
      <h2 className="h2">{t("insider.ours.title")}</h2>
      <ul className="divide-y divide-line text-sm">
        {items.map((i) => (
          <li key={i.key} className="flex items-center justify-between gap-3 py-3">
            <span>{t(`insider.ours.${i.key}`)}</span>
            {i.ok ? (
              <span className="inline-flex items-center gap-1 rounded-pill bg-success px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap text-white">
                <StatusIcon name="check" size={13} />
                {t("insider.ours.unlocked")}
              </span>
            ) : (
              <span className="whitespace-nowrap text-xs text-muted">{t("insider.ours.locked")}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
