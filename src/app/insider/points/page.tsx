import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AGENCY_DISCOUNTS_SIGNED, LEVELS, POINTS, levelProgress } from "@/lib/rules";
import { getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import type { TKey } from "@/i18n/dictionaries";
import { RedeemButton } from "./redeem-button";
import { ExchangeCard, OurRewards, hostedGuests } from "../rewards";

const EARN: { key: "meetup" | "highRating" | "spot" | "spotSaves" | "questionnaire" | "tourReferral" | "fastReply" | "leaderboard"; pts: string }[] = [
  { key: "meetup", pts: `${POINTS.meetup}` },
  { key: "highRating", pts: `+${POINTS.highRating}` },
  { key: "spot", pts: `${POINTS.spot}` },
  { key: "spotSaves", pts: `+${POINTS.spotSaves}` },
  { key: "questionnaire", pts: "2–5" },
  { key: "tourReferral", pts: `${POINTS.tourReferral}` },
  { key: "fastReply", pts: `+${POINTS.fastReply}` },
  { key: "leaderboard", pts: `+${POINTS.leaderboardTop3}` },
];

export default async function PointsPage() {
  const user = await requireUser("INSIDER");
  const { t, lang } = await getT();
  const [ledger, vouchers, redemptions, hosted] = await Promise.all([
    db.pointsEntry.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30 }),
    db.voucher.findMany({
      where: { active: true, agency: { status: "APPROVED" } },
      include: { agency: { select: { name: true, logo: true, city: true } } },
      orderBy: { pointsCost: "asc" },
    }),
    db.redemption.findMany({ where: { userId: user.id }, include: { voucher: { include: { agency: { select: { name: true } } } } }, orderBy: { createdAt: "desc" } }),
    hostedGuests(user.id),
  ]);
  const lp = levelProgress(user.lifetimePoints);

  return (
    <div className="space-y-12">
      <header className="appear space-y-2">
        <h1 className="h1">{t("insider.points.title")}</h1>
      </header>

      <div className="appear grid gap-8 sm:grid-cols-2">
        <div>
          <p className="font-display text-3xl font-bold tabular text-brand">{user.points}</p>
          <p className="text-sm text-muted">{t("insider.points.balance")}</p>
        </div>
        <div>
          <p className="font-display text-3xl font-bold tabular">{user.lifetimePoints}</p>
          <p className="text-sm text-muted">{t("insider.points.lifetime")}</p>
          <p className="mt-1 text-xs text-muted">{t("insider.points.lifetimeHint")}</p>
        </div>
      </div>

      {/* Order per concept: exchange first, then our own rewards, then levels; agency offers last. */}
      <div className="appear border-t border-line pt-8">
        <ExchangeCard hosted={hosted} t={t} />
      </div>
      <div className="appear border-t border-line pt-8">
        <OurRewards levelId={lp.level.id} held={hosted} t={t} />
      </div>

      <section className="appear overflow-x-auto border-t border-line pt-8">
        <h2 className="h2 mb-2">{t("insider.points.levelsTitle")}</h2>
        <p className="mb-4 text-sm">
          {lp.next ? t("insider.dash.toNext", { n: lp.meetupsToNext, level: t(`insider.levels.${lp.next.id}`) }) : t("insider.dash.maxLevel")}{" "}
          <span className="text-xs text-muted">{t("insider.dash.neverDrop")}</span>
        </p>
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-2 pr-3">{t("insider.points.colLevel")}</th>
              <th className="py-2 pr-3">{t("insider.points.colPoints")}</th>
              <th className="py-2 pr-3">{t("insider.points.colDiscount")}</th>
              <th className="py-2">{t("insider.points.colRewards")}</th>
            </tr>
          </thead>
          <tbody>
            {LEVELS.map((l, i) => {
              const next = LEVELS[i + 1];
              const current = l.id === lp.level.id;
              return (
                <tr key={l.id} className={`border-t border-line ${current ? "bg-brand-tint font-semibold" : ""}`}>
                  <td className="py-3 pr-3 whitespace-nowrap">
                    {t(`insider.levels.${l.id}`)} {current && <span className="chip ml-1">{t("insider.points.current")}</span>}
                  </td>
                  <td className="py-3 pr-3 whitespace-nowrap">{next ? `${l.min}–${next.min - 1}` : `${l.min}+`}</td>
                  <td className="py-3 pr-3">{l.discount ? `${l.discount}%` : "–"}</td>
                  <td className="py-3 text-xs">{t(`insider.levels.reward.${l.id}`)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="appear space-y-4 border-t border-line pt-8">
        <h2 className="h2">{t("insider.points.earnTitle")}</h2>
        <ul className="divide-y divide-line text-sm">
          {EARN.map((e) => (
            <li key={e.key} className="flex justify-between gap-3 py-3">
              <span>{t(`insider.points.earn.${e.key}` as TKey)}</span>
              <b className="tabular whitespace-nowrap text-brand">{e.pts}</b>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted">{t("insider.points.antiAbuse")}</p>
        <p className="text-xs text-muted">{t("insider.points.contentRule")}</p>
      </section>

      <section className="appear space-y-4 border-t border-line pt-8">
        <div className="space-y-1">
          <h2 className="h2">
            {t("insider.points.vouchersTitle")}{" "}
            {!AGENCY_DISCOUNTS_SIGNED && <span className="chip ml-1 align-middle text-xs">{t("insider.points.negotiating")}</span>}
          </h2>
          <p className="text-sm text-muted">{t("insider.points.vouchersHint")}</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {vouchers.map((v) => (
            <div key={v.id} className="card flex items-center gap-4">
              <span className="text-3xl">{v.agency.logo}</span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <h3 className="h3">{v.title}</h3>
                <div className="text-xs text-muted">
                  {v.agency.name} · {v.agency.city} · {t("insider.points.value", { n: v.value })}
                </div>
                <div className="text-sm font-bold text-brand">{t("insider.points.cost", { n: v.pointsCost })}</div>
              </div>
              <RedeemButton voucherId={v.id} missing={Math.max(0, v.pointsCost - user.points)} />
            </div>
          ))}
        </div>
      </section>

      <div className="appear grid gap-12 border-t border-line pt-8 md:grid-cols-2">
        <section className="space-y-3">
          <h2 className="h2">{t("insider.points.redeemedTitle")}</h2>
          {redemptions.length === 0 && <p className="text-sm text-muted">{t("insider.points.noRedeemed")}</p>}
          {redemptions.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2 border-b border-line py-3 text-sm last:border-0">
              <span>
                {r.voucher.title} <span className="text-xs text-muted">· {r.voucher.agency.name}</span>
              </span>
              <code className="rounded-sm bg-raised px-2 py-0.5 font-mono text-xs">{r.code}</code>
            </div>
          ))}
        </section>
        <section className="space-y-3">
          <h2 className="h2">{t("insider.points.ledgerTitle")}</h2>
          {ledger.length === 0 && <p className="text-sm text-muted">{t("insider.points.noLedger")}</p>}
          {ledger.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-2 border-b border-line py-3 text-sm last:border-0">
              <span>
                {t(`insider.points.reason.${e.reason}` as TKey)} <span className="text-xs text-muted">· {formatDate(e.createdAt, lang)}</span>
              </span>
              <b className="tabular font-semibold text-ink">{e.amount > 0 ? `+${e.amount}` : e.amount}</b>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
