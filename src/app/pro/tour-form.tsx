"use client";

import { useActionState } from "react";
import { useT } from "@/i18n/client";
import { DIMENSIONS, LANGUAGES, parseLanguages, parseTags } from "@/lib/matching";
import { saveTour } from "../actions/pro";
import { FormError, FormOk } from "@/components/form-message";

export type TourInitial = {
  id?: string;
  title: string;
  description: string;
  descriptionEn: string;
  category: string;
  tags: string;
  durationMinutes: number;
  price: number;
  maxGroup: number;
  languages: string;
  photos: string;
  active: boolean;
};

export function TourForm({ initial }: { initial: TourInitial }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(saveTour, undefined);
  const tags = parseTags(initial.tags);
  const langs = parseLanguages(initial.languages);
  const isDays = initial.durationMinutes >= 1440;
  const durationValue = isDays ? initial.durationMinutes / 1440 : initial.durationMinutes / 60;

  return (
    <form action={action} className="appear max-w-xl space-y-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div>
        <label className="label" htmlFor="title">{t("pro.form.name")}</label>
        <input id="title" name="title" defaultValue={initial.title} required minLength={5} maxLength={100} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="description">{t("pro.form.description")}</label>
        <textarea id="description" name="description" defaultValue={initial.description} required minLength={20} className="input min-h-28" />
      </div>
      <div>
        <label className="label" htmlFor="descriptionEn">{t("pro.form.descriptionEn")}</label>
        <textarea id="descriptionEn" name="descriptionEn" defaultValue={initial.descriptionEn} className="input min-h-20" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="category">{t("pro.form.category")}</label>
          <select id="category" name="category" defaultValue={initial.category} className="input">
            {DIMENSIONS.map((d) => (
              <option key={d} value={d}>{t(`common.cat.${d}`)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="durationValue">{t("pro.form.duration")}</label>
          <div className="flex gap-2">
            <input id="durationValue" name="durationValue" type="number" min={0.5} step={0.5} defaultValue={durationValue} className="input" />
            <select name="durationUnit" defaultValue={isDays ? "days" : "hours"} className="input w-auto">
              <option value="hours">{t("pro.form.hours")}</option>
              <option value="days">{t("pro.form.days")}</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="price">{t("pro.form.price")}</label>
          <input id="price" name="price" type="number" min={0} defaultValue={initial.price} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="maxGroup">{t("pro.form.maxGroup")}</label>
          <input id="maxGroup" name="maxGroup" type="number" min={1} defaultValue={initial.maxGroup} className="input" />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="label">{t("pro.form.tags")}</legend>
        <p className="text-xs text-muted">{t("pro.form.tagsHint")}</p>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {DIMENSIONS.map((d) => (
            <label key={d} className="flex min-h-11 items-center justify-between gap-2 border-b border-line py-1.5 text-sm">
              <span>{t(`common.cat.${d}`)}</span>
              <select name={`tag_${d}`} defaultValue={tags[d]} className="min-h-9 rounded-sm border border-line bg-raised px-2 py-1 text-ink">
                {[0, 1, 2, 3].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">{t("pro.form.languages")}</legend>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <label key={l} className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-pill bg-raised px-4 text-sm transition-colors hover:bg-brand-tint">
              <input type="checkbox" name="languages" value={l} defaultChecked={langs.includes(l)} /> {t(`common.lang.${l}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label className="label" htmlFor="photos">{t("pro.form.photos")}</label>
        <input id="photos" name="photos" defaultValue={initial.photos} placeholder="🏰,🌇,🍷" className="input" />
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={initial.active} /> {t("pro.form.active")}
      </label>
      {state?.error && <FormError>{state.error}</FormError>}
      {state?.ok && <FormOk>{t("pro.form.saved")}</FormOk>}
      <button className="btn-primary" disabled={pending}>{t("pro.form.save")}</button>
    </form>
  );
}
