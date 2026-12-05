"use client";

import { useState } from "react";
import { PARTNER_PERKS, PASS_PLANS, passSavings, type PassPlanId, type SavingsPlan } from "@/lib/pass";
import { formatEur } from "@/i18n/format";
import { useT } from "@/i18n/client";

/** "Pass se isplati već na prvom ručku": the biggest barrier is not knowing what the pass is worth. */
export function SavingsCalculator() {
  const { t } = useT();
  const [plan, setPlan] = useState<PassPlanId>("weekend");
  const [uses, setUses] = useState<SavingsPlan>({ stay: 1, food: 3, taxi: 2, museum: 1 });
  const r = passSavings(plan, uses);

  return (
    <section className="card space-y-4">
      <div>
        <h2 className="h2">🧮 {t("pass.calc.title")}</h2>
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
            <span className="text-2xl">{perk.emoji}</span>
            <span className="flex-1 text-sm">
              {t(`pass.uses.${perk.id}`)}
              <span className="block text-xs text-muted">
                {perk.discount} · ~{formatEur(perk.avg)} {t("pass.calc.perUse")}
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
      <div className={`grid gap-2 rounded-xl p-4 sm:grid-cols-3 ${r.paysOff ? "bg-green-50" : "bg-cream"}`}>
        <div>
          <div className="text-xs text-muted">{t("pass.calc.saved")}</div>
          <div className="text-2xl font-bold text-ok">{formatEur(r.saved)}</div>
        </div>
        <div>
          <div className="text-xs text-muted">{t("pass.calc.price")}</div>
          <div className="text-2xl font-bold">{formatEur(r.price)}</div>
        </div>
        <div>
          <div className="text-xs text-muted">{r.paysOff ? t("pass.calc.net") : t("pass.calc.loss")}</div>
          <div className={`text-2xl font-bold ${r.paysOff ? "text-ok" : "text-muted"}`}>{formatEur(Math.abs(r.net))}</div>
        </div>
        {r.paysOff && <div className="font-semibold text-ok sm:col-span-3">{t("pass.calc.paysOff")}</div>}
      </div>
    </section>
  );
}
