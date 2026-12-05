/**
 * Matchmaking: our own explainable algorithm (no AI service, nothing leaves the server).
 *
 * Everyone fills the same 10-card quiz. Explorer says what they want to experience,
 * Insider what they like to show, Pro Guides tag tours with the same categories.
 *
 *   Match = 100 * (0.6 * cos(interests) + 0.3 * S_style + 0.1 * S_format)
 *
 * - interests: 8 categories rated 0-3 -> cosine similarity
 * - style (cards 4,5,6,9,10): 1 - mean(|a-b| / maxDiff) over the scales
 * - format (cards 7,8): share of common choices (Jaccard) of meetup styles + group size
 * Hard filters (city, shared language, dates, verification) are applied before scoring.
 * Ratings never enter the percentage; they only break ties in the list order.
 */

export const DIMENSIONS = ["food", "nightlife", "history", "art", "nature", "sport", "shopping", "hidden"] as const;
export type Dimension = (typeof DIMENSIONS)[number];
export type Interests = Record<Dimension, number>;

export const DIMENSION_EMOJI: Record<Dimension, string> = {
  food: "🍽️",
  nightlife: "🌙",
  history: "🏛️",
  art: "🎨",
  nature: "🌿",
  sport: "🚴",
  shopping: "🛍️",
  hidden: "🗝️",
};

/** Style scales: [min, max]. */
export const SCALES = {
  tempo: [1, 5], // relaxed .. active
  timeOfDay: [1, 5], // morning .. night
  budget: [1, 3], // free / moderate / no limit
  classicHidden: [1, 5], // tourist classics .. hidden spots
  spontaneity: [1, 5], // all planned .. see as we go
} as const;
export type ScaleKey = keyof typeof SCALES;
export const SCALE_KEYS = Object.keys(SCALES) as ScaleKey[];

export const MEETUP_STYLES = ["walk", "coffee", "bar", "activity", "streetfood"] as const;
export type MeetupStyle = (typeof MEETUP_STYLES)[number];
export const GROUP_SIZES = ["solo", "pair", "group"] as const;
export type GroupSize = (typeof GROUP_SIZES)[number];

export const LANGUAGES = ["sr", "en", "de", "tr", "ru", "fr", "it", "es", "zh"] as const;

export type Profile = {
  interests: Interests;
  tempo: number;
  timeOfDay: number;
  budget: number;
  classicHidden: number;
  spontaneity: number;
  styles: MeetupStyle[];
  group: GroupSize;
};

export const WEIGHTS = { interests: 0.6, style: 0.3, format: 0.1 } as const;

export function emptyInterests(): Interests {
  return Object.fromEntries(DIMENSIONS.map((d) => [d, 0])) as Interests;
}

function clampInt(v: unknown, min: number, max: number, fallback: number) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

/** Parses and sanitises a stored profile. Returns null if missing or broken. */
export function parseProfile(json: string | null | undefined): Profile | null {
  if (!json) return null;
  try {
    const raw = JSON.parse(json) as Partial<Profile> & { interests?: Partial<Interests> };
    const interests = emptyInterests();
    for (const d of DIMENSIONS) interests[d] = clampInt(raw.interests?.[d], 0, 3, 0);
    const p: Profile = {
      interests,
      tempo: clampInt(raw.tempo, 1, 5, 3),
      timeOfDay: clampInt(raw.timeOfDay, 1, 5, 3),
      budget: clampInt(raw.budget, 1, 3, 2),
      classicHidden: clampInt(raw.classicHidden, 1, 5, 3),
      spontaneity: clampInt(raw.spontaneity, 1, 5, 3),
      styles: (raw.styles ?? []).filter((s): s is MeetupStyle => (MEETUP_STYLES as readonly string[]).includes(s)),
      group: (GROUP_SIZES as readonly string[]).includes(raw.group as string) ? (raw.group as GroupSize) : "solo",
    };
    return p;
  } catch {
    return null;
  }
}

export function cosineSimilarity(a: Interests, b: Interests): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const d of DIMENSIONS) {
    dot += a[d] * b[d];
    na += a[d] * a[d];
    nb += b[d] * b[d];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/** 1 - mean normalised difference over the style scales (1 = identical style). */
export function styleSimilarity(a: Profile, b: Profile): number {
  let sum = 0;
  for (const k of SCALE_KEYS) {
    const [min, max] = SCALES[k];
    sum += Math.abs(a[k] - b[k]) / (max - min);
  }
  return 1 - sum / SCALE_KEYS.length;
}

/** Picking every meetup style means "anything works, surprise me". */
export function anyStyle(p: Pick<Profile, "styles">) {
  return MEETUP_STYLES.every((s) => p.styles.includes(s));
}

/**
 * Share of common choices across meetup styles and group size (Jaccard).
 * Someone who is fine with anything takes on the other person's styles, so being flexible never lowers the match.
 */
export function formatSimilarity(a: Profile, b: Profile): number {
  const stylesA = anyStyle(a) && !anyStyle(b) ? b.styles : a.styles;
  const stylesB = anyStyle(b) && !anyStyle(a) ? a.styles : b.styles;
  const sa = new Set<string>([...stylesA, `group:${a.group}`]);
  const sb = new Set<string>([...stylesB, `group:${b.group}`]);
  const inter = [...sa].filter((x) => sb.has(x)).length;
  const union = new Set([...sa, ...sb]).size;
  return union === 0 ? 0 : inter / union;
}

export type MatchResult = {
  /** 0-100 */
  score: number;
  cos: number;
  style: number;
  format: number;
  /** 2-3 categories with the largest shared contribution (for the explanation) */
  topShared: Dimension[];
};

export function match(a: Profile, b: Profile): MatchResult {
  const cos = cosineSimilarity(a.interests, b.interests);
  const style = styleSimilarity(a, b);
  const format = formatSimilarity(a, b);
  const score = Math.round(100 * (WEIGHTS.interests * cos + WEIGHTS.style * style + WEIGHTS.format * format));
  const topShared = DIMENSIONS.map((d) => ({ d, c: a.interests[d] * b.interests[d] }))
    .filter((x) => x.c >= 2)
    .sort((x, y) => y.c - x.c)
    .slice(0, 3)
    .map((x) => x.d);
  return { score, cos, style, format, topShared };
}

/** "Za tebe %" for a Guided tour: cosine between the Explorer's interests and the tour tags. */
export function tourMatch(profile: Profile | null, tagsJson: string): number | null {
  if (!profile) return null;
  const tags = parseTags(tagsJson);
  return Math.round(100 * cosineSimilarity(profile.interests, tags));
}

export function parseTags(json: string | null | undefined): Interests {
  const v = emptyInterests();
  if (!json) return v;
  try {
    const raw = JSON.parse(json) as Partial<Interests>;
    for (const d of DIMENSIONS) v[d] = clampInt(raw[d], 0, 3, 0);
  } catch {
    /* ignore broken tags */
  }
  return v;
}

export function parseLanguages(s: string | null | undefined): string[] {
  return (s ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
}

export function sharedLanguages(a: string, b: string): string[] {
  const lb = parseLanguages(b);
  return parseLanguages(a).filter((l) => lb.includes(l));
}

// ---------------------------------------------------------------------------
// Wrapped: travel clubs (rule-based for the MVP; clustering later with more data)
// ---------------------------------------------------------------------------

export const CLUBS = ["nightOwls", "foodies", "seekers", "storytellers", "wanderers", "aesthetes"] as const;
export type Club = (typeof CLUBS)[number];

export const CLUB_OF: Record<Dimension, Club> = {
  nightlife: "nightOwls",
  food: "foodies",
  shopping: "foodies",
  hidden: "seekers",
  history: "storytellers",
  nature: "wanderers",
  sport: "wanderers",
  art: "aesthetes",
};

/**
 * Club look. `bg` is a brand token (CSS variable), never a hex value, so it follows the light/dark theme;
 * text on it is always `on-brand`. Clubs differ by emoji and name, not by color (one brand fill).
 * Canvas code must resolve the variable first (getComputedStyle), see wrapped-cards.tsx.
 */
const CLUB_BG = "var(--brand-purple)";
export const CLUB_STYLE: Record<Club, { emoji: string; bg: string }> = {
  nightOwls: { emoji: "🦉", bg: CLUB_BG },
  foodies: { emoji: "🍲", bg: CLUB_BG },
  seekers: { emoji: "🧭", bg: CLUB_BG },
  storytellers: { emoji: "📜", bg: CLUB_BG },
  wanderers: { emoji: "🌿", bg: CLUB_BG },
  aesthetes: { emoji: "🎨", bg: CLUB_BG },
};

export type ClubRole = "leader" | "explorer" | "loyal";

export type TravelProfile = {
  club: Club;
  role: ClubRole;
  /** Top categories with their share of all interest points (0-100) */
  top: { d: Dimension; pct: number }[];
};

/**
 * Club = from the two strongest categories (spontaneity counts toward Seekers).
 * Role: Leader if the profile strongly fits the club, Explorer if it spreads across
 * many categories, otherwise Loyal member.
 */
export function travelProfile(p: Profile): TravelProfile {
  const total = DIMENSIONS.reduce((s, d) => s + p.interests[d], 0) || 1;
  const ranked = [...DIMENSIONS].sort((x, y) => p.interests[y] - p.interests[x] || DIMENSIONS.indexOf(x) - DIMENSIONS.indexOf(y));
  const score: Record<Club, number> = { nightOwls: 0, foodies: 0, seekers: 0, storytellers: 0, wanderers: 0, aesthetes: 0 };
  for (const d of ranked.slice(0, 2)) score[CLUB_OF[d]] += p.interests[d];
  if (p.spontaneity >= 4) score.seekers += 1;
  const club = CLUBS.reduce((best, c) => (score[c] > score[best] ? c : best), CLUB_OF[ranked[0]]);

  const clubShare = DIMENSIONS.filter((d) => CLUB_OF[d] === club).reduce((s, d) => s + p.interests[d], 0) / total;
  const spread = DIMENSIONS.filter((d) => p.interests[d] >= 2).length;
  const role: ClubRole = clubShare >= 0.35 ? "leader" : spread >= 5 || p.spontaneity >= 4 ? "explorer" : "loyal";

  const top = ranked
    .slice(0, 3)
    .filter((d) => p.interests[d] > 0)
    .map((d) => ({ d, pct: Math.round((100 * p.interests[d]) / total) }));
  return { club, role, top };
}
