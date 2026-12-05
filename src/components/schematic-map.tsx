"use client";

import { useState } from "react";
import { CITY_INFO, isCity } from "@/lib/cities";

export type MapPoint = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  emoji: string;
  /** e.g. Safe Spot partner: drawn with a green ring */
  highlight?: boolean;
  sublabel?: string;
};

/**
 * Schematic city map without external tiles (works offline, no tracking):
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
        className="relative w-full overflow-hidden rounded-2xl border border-line"
        style={{
          height,
          background:
            "linear-gradient(135deg, #eef6ee 0%, #f7f3ea 55%, #e6f0f7 100%), repeating-linear-gradient(0deg, transparent 0 39px, #00000008 39px 40px)",
        }}
      >
        <svg className="absolute inset-0 h-full w-full opacity-40" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
          <path d="M0,70 C20,60 35,75 55,62 S85,40 100,48" stroke="#7fb3d5" strokeWidth="3" fill="none" />
          <path d="M10,0 L18,100 M0,30 L100,22 M45,0 L52,100 M0,85 L100,80" stroke="#d6cbb8" strokeWidth="0.6" fill="none" />
        </svg>
        {points.map((p) => {
          const active = p.id === selected;
          return (
            <button
              type="button"
              key={p.id}
              onClick={() => inputName && setSelected(p.id)}
              title={p.label}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white px-1.5 py-0.5 text-base shadow transition ${
                active ? "z-10 scale-125 border-brand" : p.highlight ? "border-ok" : "border-white"
              } ${inputName ? "cursor-pointer hover:scale-110" : "cursor-default"}`}
              style={pos(p)}
            >
              {p.emoji}
            </button>
          );
        })}
        <span className="absolute bottom-1 right-2 text-[10px] text-muted">{city}</span>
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
                className={`rounded-full border px-2.5 py-1 text-xs ${p.id === selected ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}
              >
                {p.emoji} {p.label}
                {p.highlight && <span className="ml-1 text-ok">●</span>}
              </button>
            ))}
          </div>
          {sel?.sublabel && <p className="text-xs text-muted">{sel.sublabel}</p>}
        </>
      )}
    </div>
  );
}
