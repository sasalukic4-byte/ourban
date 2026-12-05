"use client";

import { useState } from "react";
import { PARTNER_PERKS, PASS_PLANS, passSavings, type PassPlanId, type SavingsPlan } from "@/lib/pass";
import { formatEur } from "@/i18n/format";
import { useT } from "@/i18n/client";

/** Shows what the pass is worth for the user's planned partner use. */
export function SavingsCalculator() {
  const { t } = useT();
  const [plan, setPlan] = useState<PassPlanId>("weekend");
  const [uses, setUses] = useState<SavingsPlan>({ stay: 1, food: 3, taxi: 2, museum: 1 });
  const r = passSavings(plan, uses);

  return (
    <section className="appear space-y-5 border-t border-line pt-8">
      <div>
        <h2 className="h2">{t("pass.calc.title")}</h2>
        <p className="text-sm text-muted">{t("pass.calc.subtitle")}</p>
      </div>
      <label className="block">
        <span className="label">{t("pass.calc.plan")}</span>
        <select className="input w-auto" value={plan} onChange={(e) => setPlan(e.target.value as PassPlanId)}>
          {PASS_PLANS.map((p) => (
            <option key={p.id} value={p.id}>
              {t(`pass.plans.${p.id}.name`)} · {formatEur(p.price)}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        {PARTNER_PERKS.map((perk) => (
          <label key={perk.id} className="flex items-center gap-3">
            <span className="flex-1 text-sm">
              {t(`pass.uses.${perk.id}`)}
              <span className="block text-xs text-muted">
                {perk.discount} · ~<span className="tabular">{formatEur(perk.avg)}</span> {t("pass.calc.perUse")}
              </span>
            </span>
            <input
              type="number"
              min={0}
              max={30}
              className="input w-20"
              value={uses[perk.id] ?? 0}
              onChange={(e) => setUses({ ...uses, [perk.id]: Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
      <div className="grid gap-6 pt-2 sm:grid-cols-3">
        <div>
          <div className="tabular font-display text-3xl font-bold text-ink">{formatEur(r.saved)}</div>
          <div className="text-sm text-muted">{t("pass.calc.saved")}</div>
        </div>
        <div>
          <div className="tabular font-display text-3xl font-bold">{formatEur(r.price)}</div>
          <div className="text-sm text-muted">{t("pass.calc.price")}</div>
        </div>
        <div>
          <div className={`tabular font-display text-3xl font-bold ${r.paysOff ? "text-ink" : "text-muted"}`}>{formatEur(Math.abs(r.net))}</div>
          <div className="text-sm text-muted">{r.paysOff ? t("pass.calc.net") : t("pass.calc.loss")}</div>
        </div>
        {r.paysOff && (
          <div className="sm:col-span-3">
            <span className="inline-block rounded-pill bg-lime px-3 py-1 text-sm font-semibold text-on-lime">{t("pass.calc.paysOff")}</span>
          </div>
        )}
      </div>
    </section>
  );
}
