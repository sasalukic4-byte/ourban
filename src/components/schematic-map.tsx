"use client";

import { useState } from "react";
import { CITY_INFO, isCity } from "@/lib/cities";
import { CityBackdrop } from "./city-art";
import { StatusIcon } from "./ui";

export type MapPoint = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  emoji: string;
  /** e.g. Safe Spot partner: drawn on a filled verified (deep teal) pin */
  highlight?: boolean;
  sublabel?: string;
};

/**
 * Schematic city map on a hand-drawn city illustration (CityBackdrop), without external tiles (works offline, no tracking):
 * points are placed by lat/lng inside the city's bounding box.
 * With `inputName` it works as a form field: clicking a point selects it (radio-like).
 * Production: Leaflet + OpenStreetMap tiles.
 */
export function SchematicMap({
  city,
  points,
  inputName,
  defaultSelected,
  height = 260,
}: {
  city: string;
  points: MapPoint[];
  inputName?: string;
  defaultSelected?: string;
  height?: number;
}) {
  const [selected, setSelected] = useState<string | undefined>(defaultSelected);
  const b = isCity(city) ? CITY_INFO[city].bounds : null;
  const pos = (p: MapPoint) => {
    if (!b) return { left: "50%", top: "50%" };
    const x = ((p.lng - b.lngMin) / (b.lngMax - b.lngMin)) * 100;
    const y = (1 - (p.lat - b.latMin) / (b.latMax - b.latMin)) * 100;
    return { left: `${Math.min(95, Math.max(5, x))}%`, top: `${Math.min(92, Math.max(8, y))}%` };
  };
  const sel = points.find((p) => p.id === selected);

  return (
    <div className="space-y-2">
      <div
        className="relative w-full overflow-hidden rounded-lg"
        style={{ height }}
      >
        <CityBackdrop city={city} />
        {points.map((p) => {
          const active = p.id === selected;
          return (
            <button
              type="button"
              key={p.id}
              onClick={() => inputName && setSelected(p.id)}
              title={p.label}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 px-1.5 py-0.5 text-base transition ${
                active ? "z-10 scale-125 border-brand bg-raised" : p.highlight ? "border-verified bg-verified" : "border-line bg-raised"
              } ${inputName ? "cursor-pointer hover:scale-110" : "cursor-default"}`}
              style={pos(p)}
            >
              {p.emoji}
            </button>
          );
        })}
        <span className="absolute right-2 bottom-1 text-xs text-muted">{city}</span>
      </div>
      {inputName && (
        <>
          <input type="hidden" name={inputName} value={selected ?? ""} />
          <div className="flex flex-wrap gap-1.5">
            {points.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => setSelected(p.id)}
                aria-pressed={p.id === selected}
                className={`inline-flex min-h-11 items-center rounded-pill px-3 text-xs transition-colors ${p.id === selected ? "bg-brand font-semibold text-on-brand" : "bg-raised text-ink hover:bg-brand-tint"}`}
              >
                {p.emoji} {p.label}
                {p.highlight && (
                  <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-pill bg-verified text-white">
                    <StatusIcon name="shield" size={12} />
                  </span>
                )}
              </button>
            ))}
          </div>
          {sel?.sublabel && <p className="text-xs text-muted">{sel.sublabel}</p>}
        </>
      )}
    </div>
  );
}
