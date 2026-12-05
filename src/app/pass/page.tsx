import { requireUser } from "@/lib/auth";
import { PARTNER_PERKS, PASS_PLANS, PASS_REFUND_HOURS, canRefundPass, hasPass } from "@/lib/pass";
import { passUsedSince } from "@/lib/pass-usage";
import { getT } from "@/i18n/server";
import { formatDate, formatEur } from "@/i18n/format";
import type { TKey } from "@/i18n/dictionaries";
import { Notice } from "@/components/ui";
import { buyPass, refundPass } from "../actions/pass";
import { SavingsCalculator } from "./savings-calculator";

const ROWS: [TKey, TKey, TKey][] = [
  ["pass.rows.quiz", "pass.cells.yes", "pass.cells.yes"],
  ["pass.rows.requests", "pass.cells.oneRequest", "pass.cells.unlimited"],
  ["pass.rows.guided", "pass.cells.yes", "pass.cells.guidedPass"],
  ["pass.rows.partners", "pass.cells.no", "pass.cells.yes"],
  ["pass.rows.ads", "pass.cells.no", "pass.cells.yes"],
  ["pass.rows.events", "pass.cells.basic", "pass.cells.personal"],
  ["pass.rows.spots", "pass.cells.twoSpots", "pass.cells.allSpots"],
  ["pass.rows.support", "pass.cells.yes", "pass.cells.support"],
  ["pass.rows.favorite", "pass.cells.summary", "pass.cells.favorite"],
  ["pass.rows.badDay", "pass.cells.agencyRule", "pass.cells.oncePerTrip"],
];

const RULES = ["noRenew", "refund", "verification", "samePrice"] as const;

export default async function PassPage({ searchParams }: PageProps<"/pass">) {
  const user = await requireUser("EXPLORER");
  const { t, lang } = await getT();
  const { ok, refund } = await searchParams;
  const active = hasPass(user);
  const now = new Date();
  const used = active && user.passPurchasedAt ? await passUsedSince(user.id, user.passPurchasedAt) : true;
  const refundable = canRefundPass(user, used, now);
  const hoursLeft = user.passPurchasedAt
    ? Math.max(1, Math.ceil(PASS_REFUND_HOURS - (now.getTime() - user.passPurchasedAt.getTime()) / 3600_000))
    : 0;

  return (
    <div className="space-y-12">
      <header className="appear space-y-2">
        <h1 className="h1">{t("pass.title")}</h1>
        <p className="text-muted">{t("pass.subtitle")}</p>
      </header>

      {ok && active && <Notice tone="ok">{t("pass.okBanner")}</Notice>}
      {refund === "ok" && <Notice tone="ok">{t("pass.refundOk")}</Notice>}
      {refund === "no" && <Notice tone="warn">{t("pass.refundNo")}</Notice>}
      {active && user.passPlan && (
        <div className="appear flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-semibold">
            <span className="h-2.5 w-2.5 shrink-0 rounded-pill bg-brand" aria-hidden />
            {t("pass.active", { plan: t(`pass.plans.${user.passPlan as "week"}.name`), date: formatDate(user.passUntil!, lang) })}
          </span>
          {refundable && (
            <form action={refundPass}>
              <button className="btn-ghost">{t("pass.refundButton", { h: hoursLeft })}</button>
            </form>
          )}
        </div>
      )}

      <section className="appear space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {PASS_PLANS.map((p) => (
          <form key={p.id} action={buyPass} className={`card flex flex-col gap-2 p-6 ${p.id === "weekend" ? "bg-brand-tint" : ""}`}>
            <input type="hidden" name="plan" value={p.id} />
            <h3 className="h3">{t(`pass.plans.${p.id}.name`)}</h3>
            <div className="tabular font-display text-3xl font-bold">{formatEur(p.price)}</div>
            <div className="text-sm font-medium">{t(`pass.plans.${p.id}.days`)}</div>
            <p className="flex-1 text-xs text-muted">{t(`pass.plans.${p.id}.for`)}</p>
            <button className={p.id === "weekend" ? "btn-primary" : "btn-secondary"}>{active ? t("pass.extend") : t("pass.buy")}</button>
          </form>
        ))}
      </div>
      <div className="space-y-1 text-xs text-muted">
        <p>{t("pass.groupNote")}</p>
        <p>{t("pass.simulated")}</p>
      </div>
      </section>

      <SavingsCalculator />

      <section className="appear space-y-4 border-t border-line pt-8">
        <h2 className="h2">{t("pass.rules.title")}</h2>
        <ul className="list-disc space-y-2 pl-5">
          {RULES.map((r) => (
            <li key={r}>{t(`pass.rules.${r}`)}</li>
          ))}
        </ul>
      </section>

      <section className="appear overflow-x-auto border-t border-line pt-8">
        <h2 className="h2 mb-4">{t("pass.compareTitle")}</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="py-3 pr-4" />
              <th className="py-2 pr-4">{t("pass.free")}</th>
              <th className="py-2 text-brand">{t("pass.title")}</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([row, free, paid]) => (
              <tr key={row} className="border-b border-line last:border-0">
                <td className="py-2 pr-4">{t(row)}</td>
                <td className="py-2 pr-4 text-muted">{t(free)}</td>
                <td className="py-2 font-medium">{t(paid)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="appear space-y-4 border-t border-line pt-8">
        <h2 className="h2">{t("pass.perksTitle")}</h2>
        <ul className="divide-y divide-line">
          {PARTNER_PERKS.map((perk) => (
            <li key={perk.id} className="flex min-h-14 items-center gap-3 py-3">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <div className="font-semibold">{t(`pass.perks.${perk.id}`)}</div>
                <div className="inline-block rounded-pill bg-lime px-2.5 py-0.5 text-sm font-semibold text-on-lime">{perk.discount}</div>
              </div>
              {active ? <code className="rounded-sm bg-surface px-2 py-1 text-xs font-bold">{perk.code}</code> : <span className="text-xl" aria-hidden>🔒</span>}
            </li>
          ))}
        </ul>
        {!active && <p className="text-sm text-muted">{t("pass.perksLocked")}</p>}
        <p className="text-xs text-muted">{t("pass.partnerNote")}</p>
      </section>

      <div className="appear">
        <Notice tone="ok">{t("pass.guarantee")}</Notice>
      </div>

    </div>
  );
}
