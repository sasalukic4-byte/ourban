import type { ReactNode } from "react";

/**
 * Stylized, hand-drawn city maps (illustration, not a live map): rivers, islands, parks, main streets,
 * neighbourhood names and landmarks, placed roughly where they are inside CITY_INFO bounds,
 * so points positioned by lat/lng land in the right part of town. No tiles, no network, no tracking.
 * Coordinates are percentages of the map box (x from the left, y from the top).
 */

type Xy = [number, number];
type Art = {
  /** River center lines (SVG path in a 0-100 box) with width in px */
  rivers: { d: string; w: number }[];
  lakes?: { c: Xy; r: Xy }[];
  /** Parks, islands, fortresses (green ellipses) */
  parks: { c: Xy; r: Xy }[];
  roads: string[];
  railway?: string;
  areas: Record<string, Xy>;
  landmarks: { at: Xy; emoji: string; name: string }[];
};

const ART: Record<string, Art> = {
  Beograd: {
    rivers: [
      { d: "M0,96 C14,89 24,81 34,69 S50,41 58,31", w: 12 },
      { d: "M0,3 C15,7 28,13 40,20 S54,30 58,31 C68,33 80,32 100,22", w: 18 },
    ],
    lakes: [{ c: [27, 84], r: [6, 1.6] }],
    parks: [
      { c: [24, 81], r: [7, 2.6] },
      { c: [50, 23], r: [5, 3] },
      { c: [60, 33], r: [3, 3] },
      { c: [71, 48], r: [2.5, 2.5] },
      { c: [86, 82], r: [6, 5] },
    ],
    roads: ["M34,69 L100,76", "M60,36 L76,100", "M0,46 L34,60", "M38,44 L100,52", "M22,0 L30,100"],
    areas: {
      Zemun: [18, 20],
      "Novi Beograd": [27, 50],
      Savamala: [51, 44],
      "Stari grad": [67, 39],
      Dorćol: [69, 27],
      Vračar: [70, 64],
      "Ada Ciganlija": [22, 91],
    },
    landmarks: [
      { at: [60, 29], emoji: "🏰", name: "Kalemegdan" },
      { at: [76, 72], emoji: "⛪", name: "Hram Svetog Save" },
      { at: [9, 30], emoji: "🗼", name: "Gardoš" },
    ],
  },
  "Novi Sad": {
    rivers: [
      { d: "M0,88 C20,82 40,78 55,72 S77,58 84,45 S94,22 100,17", w: 20 },
      { d: "M0,8 C30,12 60,5 100,10", w: 4 },
    ],
    parks: [
      { c: [91, 51], r: [6, 8] },
      { c: [63, 45], r: [3.5, 3] },
      { c: [24, 47], r: [4, 3.5] },
      { c: [50, 79], r: [4, 1.5] },
    ],
    roads: ["M45,0 L41,84", "M0,40 L80,34", "M20,100 L60,10", "M62,62 L100,64"],
    areas: {
      "Stari grad": [58, 36],
      Podbara: [76, 22],
      Liman: [33, 70],
      Štrand: [45, 61],
      Petrovaradin: [86, 70],
    },
    landmarks: [
      { at: [88, 44], emoji: "🏰", name: "Tvrđava" },
      { at: [47, 22], emoji: "⛪", name: "Katedrala" },
      { at: [22, 42], emoji: "🌳", name: "Futoški park" },
    ],
  },
  Niš: {
    rivers: [{ d: "M0,40 C20,34 35,28 50,32 S80,37 100,30", w: 12 }],
    parks: [
      { c: [40, 20], r: [8, 6] },
      { c: [70, 60], r: [4, 3] },
    ],
    roads: ["M0,62 L100,56", "M46,36 L52,100", "M20,100 L35,30", "M60,35 L100,85"],
    areas: {
      Tvrđava: [36, 11],
      Centar: [42, 52],
      Kopitareva: [60, 46],
      Medijana: [87, 20],
      "Ćele kula": [86, 82],
    },
    landmarks: [
      { at: [41, 22], emoji: "🏰", name: "Niška tvrđava" },
      { at: [28, 46], emoji: "🗽", name: "Trg kralja Milana" },
      { at: [70, 58], emoji: "🌳", name: "Park Čair" },
    ],
  },
  Kragujevac: {
    rivers: [{ d: "M0,58 C25,52 50,57 75,50 S95,46 100,44", w: 7 }],
    parks: [
      { c: [13, 72], r: [12, 13] },
      { c: [55, 30], r: [4, 3] },
    ],
    roads: ["M0,32 L100,36", "M50,0 L55,100", "M25,100 L48,40", "M60,45 L100,90"],
    areas: {
      Centar: [53, 46],
      Šumarice: [14, 89],
      Stanovo: [62, 13],
    },
    landmarks: [
      { at: [14, 68], emoji: "🕊️", name: "Spomen-park Šumarice" },
      { at: [47, 37], emoji: "⛪", name: "Stara crkva" },
      { at: [57, 27], emoji: "🌳", name: "Veliki park" },
    ],
  },
  Subotica: {
    rivers: [],
    lakes: [{ c: [82, 63], r: [12, 9] }],
    parks: [
      { c: [30, 28], r: [6, 5] },
      { c: [70, 52], r: [4, 3] },
    ],
    roads: ["M0,62 L100,70", "M18,0 L20,100", "M20,62 L75,58"],
    railway: "M0,42 L100,56",
    areas: {
      Centar: [19, 56],
      Prozivka: [26, 18],
      Palić: [84, 80],
    },
    landmarks: [
      { at: [17, 68], emoji: "🏛️", name: "Gradska kuća" },
      { at: [82, 60], emoji: "⛵", name: "Palićko jezero" },
      { at: [91, 48], emoji: "🦩", name: "ZOO Palić" },
    ],
  },
};

// Only brand tokens: map tints are mixed from status colors and the raised surface, so they follow light and dark themes.
const LAND = "color-mix(in srgb, var(--surface) 55%, var(--surface-raised))";
const WATER = "color-mix(in srgb, var(--status-info) 38%, var(--surface-raised))";
const PARK = "color-mix(in srgb, var(--status-success) 22%, var(--surface-raised))";
const ROAD_EDGE = "var(--line)";
const ROAD = "var(--surface-raised)";

/** Background layer: fills its (relative) parent. */
export function CityBackdrop({ city, showAreas = true, showLandmarks = true }: { city: string; showAreas?: boolean; showLandmarks?: boolean }) {
  const art = ART[city];
  return (
    <div className="pointer-events-none absolute inset-0 select-none" style={{ background: LAND }} aria-hidden>
      <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
        {/* faint street grid */}
        <path d="M0,20 H100 M0,40 H100 M0,60 H100 M0,80 H100 M20,0 V100 M40,0 V100 M60,0 V100 M80,0 V100" stroke="var(--line)" strokeOpacity="0.5" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
        {art?.parks.map((p, i) => <ellipse key={`p${i}`} cx={p.c[0]} cy={p.c[1]} rx={p.r[0]} ry={p.r[1]} fill={PARK} />)}
        {art?.roads.map((d, i) => (
          <g key={`r${i}`}>
            <path d={d} stroke={ROAD_EDGE} strokeWidth="5" fill="none" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
            <path d={d} stroke={ROAD} strokeWidth="3" fill="none" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          </g>
        ))}
        {art?.railway && <path d={art.railway} stroke="var(--ink-muted)" strokeWidth="2" strokeDasharray="6 4" fill="none" vectorEffect="non-scaling-stroke" />}
        {art?.rivers.map((r, i) => (
          <path key={`w${i}`} d={r.d} stroke={WATER} strokeWidth={r.w} fill="none" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
        ))}
        {art?.lakes?.map((l, i) => <ellipse key={`l${i}`} cx={l.c[0]} cy={l.c[1]} rx={l.r[0]} ry={l.r[1]} fill={WATER} />)}
        {/* islands drawn again on top of the rivers */}
        {art?.parks.map((p, i) => <ellipse key={`i${i}`} cx={p.c[0]} cy={p.c[1]} rx={p.r[0]} ry={p.r[1]} fill={PARK} opacity="0.95" />)}
      </svg>
      {showAreas &&
        art &&
        Object.entries(art.areas).map(([name, at]) => (
          <Pin key={name} at={at}>
            <span className="text-xs font-semibold text-muted">{name}</span>
          </Pin>
        ))}
      {showLandmarks &&
        art?.landmarks.map((l) => (
          <Pin key={l.name} at={l.at}>
            <span className="flex flex-col items-center leading-none">
              <span className="text-sm">{l.emoji}</span>
              <span className="mt-0.5 whitespace-nowrap text-xs font-medium text-muted">{l.name}</span>
            </span>
          </Pin>
        ))}
    </div>
  );
}

function Pin({ at, children }: { at: Xy; children: ReactNode }) {
  return (
    <span className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${at[0]}%`, top: `${at[1]}%` }}>
      {children}
    </span>
  );
}

/** Neighbourhoods drawn on the map, for pages that place things by area instead of coordinates. */
export function areaPosition(city: string, area: string): Xy | null {
  return ART[city]?.areas[area] ?? null;
}

/**
 * Static city map with a count per neighbourhood (e.g. how many Ourbanites live there).
 * Only the neighbourhood is shown, never an address.
 */
export function AreaMap({ city, counts, label, height = 220 }: { city: string; counts: Record<string, number>; label: (n: number) => string; height?: number }) {
  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-line" style={{ height }}>
      <CityBackdrop city={city} showAreas={false} />
      {Object.entries(ART[city]?.areas ?? {}).map(([name, at]) => {
        const n = counts[name] ?? 0;
        return (
          <Pin key={name} at={at}>
            <span
              className={`whitespace-nowrap rounded-pill px-2 py-0.5 text-xs font-semibold ${
                n ? "bg-brand text-on-brand" : "bg-raised/80 text-muted"
              }`}
            >
              {name}
              {n > 0 && ` · ${label(n)}`}
            </span>
          </Pin>
        );
      })}
      <span className="absolute bottom-1 right-2 text-xs text-muted">{city}</span>
    </div>
  );
}
