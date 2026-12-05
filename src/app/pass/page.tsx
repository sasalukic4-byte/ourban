import { requireUser } from "@/lib/auth";
import { PARTNER_PERKS, PASS_PLANS, hasPass } from "@/lib/pass";
import { getT } from "@/i18n/server";
import { formatDate, formatEur } from "@/i18n/format";
import type { TKey } from "@/i18n/dictionaries";
import { Notice } from "@/components/ui";
import { activatePass } from "../actions/profile";

const ROWS: [TKey, TKey, TKey][] = [
  ["pass.rows.quiz", "pass.cells.yes", "pass.cells.yes"],
  ["pass.rows.requests", "pass.cells.oneRequest", "pass.cells.unlimited"],
  ["pass.rows.guided", "pass.cells.yes", "pass.cells.guidedPass"],
  ["pass.rows.partners", "pass.cells.no", "pass.cells.yes"],
  ["pass.rows.ads", "pass.cells.no", "pass.cells.yes"],
  ["pass.rows.events", "pass.cells.basic", "pass.cells.personal"],
  ["pass.rows.spots", "pass.cells.twoSpots", "pass.cells.allSpots"],
  ["pass.rows.support", "pass.cells.yes", "pass.cells.support"],
];

export default async function PassPage({ searchParams }: PageProps<"/pass">) {
  const user = await requireUser("EXPLORER");
  const { t, lang } = await getT();
  const { ok } = await searchParams;
  const active = hasPass(user);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="h1">⭐ {t("pass.title")}</h1>
        <p className="text-muted">{t("pass.subtitle")}</p>
      </div>

      {ok && active && <Notice tone="ok">{t("pass.okBanner")}</Notice>}
      {active && user.passPlan && (
        <div className="card bg-amber-50 font-semibold">
          ⭐ {t("pass.active", { plan: t(`pass.plans.${user.passPlan as "week"}.name`), date: formatDate(user.passUntil!, lang) })}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {PASS_PLANS.map((p) => (
          <form key={p.id} action={activatePass} className={`card flex flex-col gap-3 ${p.id === "weekend" ? "border-brand" : ""}`}>
            <input type="hidden" name="plan" value={p.id} />
            <div className="text-lg font-bold">{t(`pass.plans.${p.id}.name`)}</div>
            <div className="text-3xl font-extrabold text-brand">{formatEur(p.price)}</div>
            <div className="text-sm font-medium">{t(`pass.plans.${p.id}.days`)}</div>
            <p className="flex-1 text-sm text-muted">{t(`pass.plans.${p.id}.for`)}</p>
            <button className={p.id === "weekend" ? "btn-primary" : "btn-ghost"}>{active ? t("pass.extend") : t("pass.buy")}</button>
          </form>
        ))}
      </div>
      <p className="-mt-4 text-xs text-muted">{t("pass.simulated")}</p>

      <section className="card overflow-x-auto">
        <h2 className="h2 mb-3">{t("pass.compareTitle")}</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="py-2 pr-4">{t("pass.feature")}</th>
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

      <section className="space-y-3">
        <h2 className="h2">{t("pass.perksTitle")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {PARTNER_PERKS.map((perk) => (
            <div key={perk.id} className="card flex items-center gap-3">
              <span className="text-3xl">{perk.emoji}</span>
              <div className="flex-1">
                <div className="font-semibold">{t(`pass.perks.${perk.id}`)}</div>
                <div className="text-sm text-ok">{perk.discount}</div>
              </div>
              {active ? <code className="rounded bg-cream px-2 py-1 text-xs font-bold">{perk.code}</code> : <span className="text-xl">🔒</span>}
            </div>
          ))}
        </div>
        {!active && <p className="text-sm text-muted">{t("pass.perksLocked")}</p>}
        <p className="text-xs text-muted">{t("pass.partnerNote")}</p>
      </section>

      <Notice tone="ok">🛡️ {t("pass.guarantee")}</Notice>
    </div>
  );
}
