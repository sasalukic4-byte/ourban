/**
 * Insider questionnaires: short themed forms about local knowledge
 * ("Where is the best burek in your area?"). A moderator approves each answer
 * before it is used; points (2-5) come only after approval; max 2 per month.
 *
 * The same content feeds three places: the hidden spots map in City Pass,
 * matchmaking recommendations and the anonymous aggregate report for partner agencies.
 * Structured answers (scale/choice) can be aggregated; free text is never shared with partners.
 */
import type { Lang } from "@/i18n/names";

type L = Record<Lang, string>;
export type ScaleQuestion = { id: string; type: "scale"; text: L; low: L; high: L };
export type ChoiceQuestion = { id: string; type: "choice"; text: L; options: { id: string; label: L }[] };
export type TextQuestion = { id: string; type: "text"; text: L; required?: boolean };
export type Question = ScaleQuestion | ChoiceQuestion | TextQuestion;

export type Questionnaire = { id: string; emoji: string; points: number; title: L; description: L; questions: Question[] };

export const QUESTIONNAIRES: Questionnaire[] = [
  {
    id: "food",
    emoji: "🥐",
    points: 3,
    title: { sr: "Hrana u mom kraju", en: "Food in my area" },
    description: { sr: "Gde se u tvom kraju jede najbolje, a da nije na Instagramu?", en: "Where do people in your area really eat?" },
    questions: [
      { id: "burek", type: "text", required: true, text: { sr: "Gde je najbolji burek ili doručak u tvom kraju i zašto?", en: "Best burek or breakfast in your area, and why?" } },
      {
        id: "price",
        type: "choice",
        text: { sr: "Cena večere za dvoje u lokalnoj kafani", en: "Dinner for two at a local kafana" },
        options: [
          { id: "lt20", label: { sr: "do 20 €", en: "under €20" } },
          { id: "20to40", label: { sr: "20–40 €", en: "€20–40" } },
          { id: "40to60", label: { sr: "40–60 €", en: "€40–60" } },
          { id: "gt60", label: { sr: "preko 60 €", en: "over €60" } },
        ],
      },
      { id: "touristTrap", type: "scale", text: { sr: "Koliko su lokali u centru „zamka za turiste“?", en: "How touristy are the places in the centre?" }, low: { sr: "nimalo", en: "not at all" }, high: { sr: "potpuno", en: "totally" } },
    ],
  },
  {
    id: "events",
    emoji: "📅",
    points: 5,
    title: { sr: "Događaji ovog meseca", en: "Events this month" },
    description: { sr: "Koji događaji ovog meseca nisu na Instagramu?", en: "Which events this month are not on Instagram?" },
    questions: [
      { id: "event", type: "text", required: true, text: { sr: "Opiši jedan događaj: šta, gde, kada i za koga je.", en: "Describe one event: what, where, when and who it is for." } },
      {
        id: "kind",
        type: "choice",
        text: { sr: "Vrsta događaja", en: "Type of event" },
        options: [
          { id: "music", label: { sr: "muzika", en: "music" } },
          { id: "food", label: { sr: "gastro", en: "food" } },
          { id: "culture", label: { sr: "kultura", en: "culture" } },
          { id: "sport", label: { sr: "sport", en: "sport" } },
          { id: "tradition", label: { sr: "tradicija", en: "tradition" } },
        ],
      },
    ],
  },
  {
    id: "visitors",
    emoji: "🧭",
    points: 2,
    title: { sr: "Moj grad za posetioce", en: "My city for visitors" },
    description: { sr: "Kako se turisti snalaze u tvom gradu?", en: "How easy is your city for visitors?" },
    questions: [
      { id: "safety", type: "scale", text: { sr: "Koliko je grad bezbedan noću za turiste?", en: "How safe is the city at night for tourists?" }, low: { sr: "nimalo", en: "not at all" }, high: { sr: "potpuno", en: "completely" } },
      { id: "transport", type: "scale", text: { sr: "Koliko je lako snaći se javnim prevozom?", en: "How easy is public transport?" }, low: { sr: "veoma teško", en: "very hard" }, high: { sr: "veoma lako", en: "very easy" } },
      {
        id: "missed",
        type: "choice",
        text: { sr: "Šta turisti najčešće propuste?", en: "What do tourists miss most often?" },
        options: [
          { id: "food", label: { sr: "lokalnu hranu", en: "local food" } },
          { id: "nightlife", label: { sr: "noćni život", en: "nightlife" } },
          { id: "history", label: { sr: "istoriju", en: "history" } },
          { id: "nature", label: { sr: "prirodu", en: "nature" } },
          { id: "art", label: { sr: "umetnost", en: "art" } },
        ],
      },
    ],
  },
];

export function getQuestionnaire(id: string) {
  return QUESTIONNAIRES.find((q) => q.id === id) ?? null;
}

/** Validates raw form answers against the definition. Returns null if invalid. */
export function validateAnswers(q: Questionnaire, raw: Record<string, unknown>): Record<string, string | number> | null {
  const out: Record<string, string | number> = {};
  for (const question of q.questions) {
    const v = raw[question.id];
    if (question.type === "scale") {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1 || n > 5) return null;
      out[question.id] = n;
    } else if (question.type === "choice") {
      if (typeof v !== "string" || !question.options.some((o) => o.id === v)) return null;
      out[question.id] = v;
    } else {
      const t = typeof v === "string" ? v.trim().slice(0, 500) : "";
      if (question.required && t.length < 20) return null;
      if (t) out[question.id] = t;
    }
  }
  return out;
}
