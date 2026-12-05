/**
 * Matchmaking: our own explainable algorithm (no external AI service, no user
 * data leaves the server).
 *
 * Every user fills the same "this or that" quiz. Each answer adds weight to one
 * or more interest dimensions, giving a vector. Two users are compared with
 * cosine similarity, which measures how similar the *shape* of their interests
 * is regardless of how many answers pushed each value up. A shared language is
 * required for a real conversation, so no shared language means a strong penalty.
 */

export const DIMENSIONS = [
  "food",
  "nightlife",
  "history",
  "nature",
  "art",
  "active",
  "slow",
  "budget",
] as const;

export type Dimension = (typeof DIMENSIONS)[number];
export type InterestVector = Record<Dimension, number>;

export const DIMENSION_LABELS: Record<Dimension, string> = {
  food: "hrana i kafane",
  nightlife: "noćni život",
  history: "istorija",
  nature: "priroda i reke",
  art: "umetnost i kultura",
  active: "aktivan odmor",
  slow: "opušten tempo",
  budget: "povoljna mesta",
};

export const DIMENSION_EMOJI: Record<Dimension, string> = {
  food: "🍽️",
  nightlife: "🌙",
  history: "🏛️",
  nature: "🌿",
  art: "🎨",
  active: "🚴",
  slow: "☕",
  budget: "💸",
};

/** One quiz round: pick A or B. Each option adds weights to dimensions. */
export type QuizQuestion = {
  id: string;
  prompt: string;
  a: { label: string; emoji: string; weights: Partial<InterestVector> };
  b: { label: string; emoji: string; weights: Partial<InterestVector> };
};

export const QUIZ: QuizQuestion[] = [
  {
    id: "evening",
    prompt: "Petak uveče u novom gradu…",
    a: { label: "Splav i muzika do jutra", emoji: "🎶", weights: { nightlife: 3, active: 1 } },
    b: { label: "Duga večera u staroj kafani", emoji: "🍷", weights: { food: 3, slow: 1 } },
  },
  {
    id: "morning",
    prompt: "Jutro počinješ sa…",
    a: { label: "Burek i jogurt iz pekare", emoji: "🥐", weights: { food: 2, budget: 2 } },
    b: { label: "Trčanje uz reku", emoji: "🏃", weights: { active: 3, nature: 1 } },
  },
  {
    id: "museum",
    prompt: "Pada kiša. Biraš…",
    a: { label: "Muzej i priče o prošlosti", emoji: "🏛️", weights: { history: 3, art: 1 } },
    b: { label: "Galerija ili koncert", emoji: "🎨", weights: { art: 3, nightlife: 1 } },
  },
  {
    id: "weekend",
    prompt: "Slobodan dan van centra…",
    a: { label: "Izlet na Avalu ili Adu", emoji: "🌲", weights: { nature: 3, active: 1 } },
    b: { label: "Šetnja kroz stare kvartove", emoji: "🏘️", weights: { history: 2, slow: 1, art: 1 } },
  },
  {
    id: "pace",
    prompt: "Tvoj tempo putovanja…",
    a: { label: "Što više mesta, što brže", emoji: "⚡", weights: { active: 2, nightlife: 1 } },
    b: { label: "Malo mesta, ali s guštom", emoji: "🐢", weights: { slow: 3 } },
  },
  {
    id: "money",
    prompt: "Kad je reč o novcu…",
    a: { label: "Skrivena, jeftina mesta", emoji: "🪙", weights: { budget: 3 } },
    b: { label: "Vredi platiti za doživljaj", emoji: "✨", weights: { food: 1, art: 1, slow: 1 } },
  },
  {
    id: "story",
    prompt: "Od vodiča najviše želiš…",
    a: { label: "Priče i legende grada", emoji: "📜", weights: { history: 3 } },
    b: { label: "Gde lokalci stvarno izlaze", emoji: "🍻", weights: { nightlife: 2, food: 1, budget: 1 } },
  },
  {
    id: "photo",
    prompt: "Savršena fotka sa puta je…",
    a: { label: "Zalazak sunca na ušću", emoji: "🌅", weights: { nature: 2, slow: 1 } },
    b: { label: "Mural u skrivenom dvorištu", emoji: "🖌️", weights: { art: 2, history: 1 } },
  },
];

export function emptyVector(): InterestVector {
  return Object.fromEntries(DIMENSIONS.map((d) => [d, 0])) as InterestVector;
}

/** answers: question id -> "a" | "b" */
export function vectorFromAnswers(answers: Record<string, "a" | "b">): InterestVector {
  const v = emptyVector();
  for (const q of QUIZ) {
    const choice = answers[q.id];
    if (!choice) continue;
    const weights = q[choice].weights;
    for (const [dim, w] of Object.entries(weights) as [Dimension, number][]) {
      v[dim] += w;
    }
  }
  return v;
}

export function cosineSimilarity(a: InterestVector, b: InterestVector): number {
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

export function parseLanguages(s: string | null | undefined): string[] {
  return (s ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
}

export const NO_SHARED_LANGUAGE_FACTOR = 0.5;

export type MatchResult = {
  /** 0-100 */
  score: number;
  sharedInterests: Dimension[];
  sharedLanguages: string[];
  reason: string;
};

export function match(
  a: { interests: InterestVector; languages: string[] },
  b: { interests: InterestVector; languages: string[] },
): MatchResult {
  const sim = cosineSimilarity(a.interests, b.interests);
  const sharedLanguages = a.languages.filter((l) => b.languages.includes(l));
  const factor = sharedLanguages.length > 0 ? 1 : NO_SHARED_LANGUAGE_FACTOR;
  const score = Math.round(sim * factor * 100);

  // Shared interests: dimensions that are strong for both (>= 40% of each one's max)
  const maxA = Math.max(...DIMENSIONS.map((d) => a.interests[d]), 1);
  const maxB = Math.max(...DIMENSIONS.map((d) => b.interests[d]), 1);
  const sharedInterests = DIMENSIONS.filter(
    (d) => a.interests[d] >= 0.4 * maxA && b.interests[d] >= 0.4 * maxB,
  ).sort((x, y) => a.interests[y] + b.interests[y] - (a.interests[x] + b.interests[x]));

  let reason: string;
  if (sharedInterests.length === 0) {
    reason = "Različita interesovanja: možda baš zato zanimljivo iskustvo.";
  } else {
    const top = sharedInterests.slice(0, 3).map((d) => DIMENSION_LABELS[d]);
    reason = `Zajedničko vam je: ${top.join(" · ")}.`;
  }
  if (sharedLanguages.length === 0) {
    reason += " Nemate zajednički jezik.";
  }

  return { score, sharedInterests, sharedLanguages, reason };
}

export function parseInterests(json: string | null | undefined): InterestVector | null {
  if (!json) return null;
  try {
    const raw = JSON.parse(json) as Partial<InterestVector>;
    const v = emptyVector();
    for (const d of DIMENSIONS) {
      const n = Number(raw[d]);
      v[d] = Number.isFinite(n) && n >= 0 ? n : 0;
    }
    return v;
  } catch {
    return null;
  }
}

export const LANGUAGE_LABELS: Record<string, string> = {
  sr: "srpski",
  en: "engleski",
  de: "nemački",
  ru: "ruski",
  fr: "francuski",
  it: "italijanski",
  es: "španski",
  zh: "kineski",
  tr: "turski",
};
