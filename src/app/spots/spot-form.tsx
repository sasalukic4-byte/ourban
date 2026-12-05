"use client";

import { useActionState, useState } from "react";
import { createSpot } from "../actions/spots";
import { useT } from "@/i18n/client";
import { CITY_INFO, isCity } from "@/lib/cities";
import { DIMENSIONS } from "@/lib/matching";
import type { TKey } from "@/i18n/dictionaries";
import { FormError, FormMessage } from "@/components/form-message";
import { CityBackdrop } from "@/components/city-art";

const ICONS = ["📍", "🥐", "🍷", "🎶", "🎨", "🏰", "🌿", "🌅", "📚", "☕", "🛍️", "🗝️"];

/** Add-a-spot form with a click-to-place point on the schematic city map. */
export function SpotForm({ city, areas }: { city: string; areas: string[] }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(createSpot, undefined);
  const b = isCity(city) ? CITY_INFO[city].bounds : { latMin: 0, latMax: 1, lngMin: 0, lngMax: 1 };
  const [pt, setPt] = useState({ x: 50, y: 50 });
  const [photo, setPhoto] = useState(ICONS[0]);
  const lat = b.latMax - (pt.y / 100) * (b.latMax - b.latMin);
  const lng = b.lngMin + (pt.x / 100) * (b.lngMax - b.lngMin);

  return (
    <form id="add" action={action} className="card space-y-3">
      <div>
        <h2 className="h2">{t("spots.add.title")}</h2>
        <p className="text-xs text-muted">{t("spots.add.hint")}</p>
        <p className="mt-1 text-xs text-muted">{t("spots.add.checks")}</p>
      </div>
      <div>
        <label className="label" htmlFor="title">{t("spots.add.name")}</label>
        <input id="title" name="title" required minLength={4} maxLength={80} className="input" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="category">{t("spots.add.category")}</label>
          <select id="category" name="category" required className="input" defaultValue="">
            <option value="" disabled>–</option>
            {DIMENSIONS.map((d) => (
              <option key={d} value={d}>{t(`common.cat.${d}` as TKey)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="area">{t("spots.add.area")}</label>
          <select id="area" name="area" required className="input" defaultValue="">
            <option value="" disabled>–</option>
            {areas.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">{t("spots.add.description")}</label>
        <textarea id="description" name="description" required minLength={60} maxLength={800} className="input min-h-24" />
        <p className="text-xs text-muted">{t("spots.add.descriptionHint")}</p>
      </div>
      <div>
        <div className="label">{t("spots.add.photo")}</div>
        <input type="hidden" name="photo" value={photo} />
        <div className="flex flex-wrap gap-1">
          {ICONS.map((i) => (
            <button type="button" key={i} onClick={() => setPhoto(i)} aria-pressed={photo === i} className={`flex h-11 w-11 items-center justify-center rounded-sm border text-lg ${photo === i ? "border-brand bg-brand-tint" : "border-line bg-raised"}`}>
              {i}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="label">{t("spots.add.point")}</div>
        <div
          role="button"
          tabIndex={0}
          aria-label={t("spots.add.pointHint")}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setPt({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          className="relative h-44 w-full cursor-crosshair overflow-hidden rounded-lg border border-line"
        >
          <CityBackdrop city={city} showLandmarks={false} />
          <span className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-2xl" style={{ left: `${pt.x}%`, top: `${pt.y}%` }}>
            {photo}
          </span>
        </div>
        <p className="text-xs text-muted">{t("spots.add.pointHint")}</p>
        <input type="hidden" name="lat" value={lat.toFixed(5)} />
        <input type="hidden" name="lng" value={lng.toFixed(5)} />
      </div>
      {state?.error && <FormError>{state.error}</FormError>}
      {state?.ok && (
        <FormMessage tone={state.flags?.length ? "warning" : "success"}>
          {state.flags?.length
            ? t("spots.add.sentFlagged", { flags: state.flags.map((f) => t(`spots.add.flag.${f}` as TKey)).join(", ") })
            : t("spots.add.sent")}
        </FormMessage>
      )}
      <button className="btn-primary" disabled={pending}>{t("spots.add.submit")}</button>
    </form>
  );
}
