"use client";

import { useActionState } from "react";
import { saveAvailability } from "../actions/insider";
import { useT } from "@/i18n/client";
import { TIMES, type Availability } from "@/lib/availability";
import { FormError, FormOk } from "@/components/form-message";

const DAYS = [1, 2, 3, 4, 5, 6, 0] as const;

export function AvailabilityForm({ value }: { value: Availability }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(saveAvailability, undefined);
  return (
    <form action={action} className="max-w-xl space-y-5">
      <div>
        <h2 className="h2">{t("insider.avail.title")}</h2>
        <p className="text-xs text-muted">{t("insider.avail.hint")}</p>
      </div>
      <fieldset>
        <legend className="label">{t("insider.avail.days")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {DAYS.map((d) => (
            <label key={d} className="cursor-pointer">
              <input type="checkbox" name="days" value={d} defaultChecked={value.days.includes(d)} className="peer sr-only" />
              <span className="inline-flex min-h-11 items-center rounded-pill border border-line bg-raised px-4 text-sm text-ink peer-checked:border-brand peer-checked:bg-brand-tint peer-checked:font-semibold peer-checked:text-on-brand-tint">
                {t(`insider.avail.day${d}`)}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">{t("insider.avail.times")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {TIMES.map((tm) => (
            <label key={tm} className="cursor-pointer">
              <input type="checkbox" name="times" value={tm} defaultChecked={value.times.includes(tm)} className="peer sr-only" />
              <span className="inline-flex min-h-11 items-center rounded-pill border border-line bg-raised px-4 text-sm text-ink peer-checked:border-brand peer-checked:bg-brand-tint peer-checked:font-semibold peer-checked:text-on-brand-tint">
                {t(`insider.avail.${tm}`)}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="maxPerWeek">{t("insider.avail.maxPerWeek")}</label>
        <input id="maxPerWeek" name="maxPerWeek" type="number" min={1} max={14} defaultValue={value.maxPerWeek} className="input w-24" />
      </div>
      {state?.error && <FormError>{state.error}</FormError>}
      {state?.ok && <FormOk>{t("common.saved")}</FormOk>}
      <button className="btn-primary" disabled={pending}>{t("common.save")}</button>
    </form>
  );
}
