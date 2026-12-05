/**
 * City surveys locals fill in for points. Questions are structured (scale / choice)
 * so answers can be aggregated anonymously; free text is optional and never shown to partners.
 */

export type ScaleQuestion = { id: string; type: "scale"; text: string; low: string; high: string };
export type ChoiceQuestion = { id: string; type: "choice"; text: string; options: string[] };
export type TextQuestion = { id: string; type: "text"; text: string };
export type Question = ScaleQuestion | ChoiceQuestion | TextQuestion;

export type Survey = { id: string; title: string; emoji: string; description: string; questions: Question[] };

export const SURVEYS: Survey[] = [
  {
    id: "visitors",
    title: "Moj grad za posetioce",
    emoji: "🧭",
    description: "Kako se turisti snalaze u tvom gradu?",
    questions: [
      { id: "safety", type: "scale", text: "Koliko je grad bezbedan noću za turiste?", low: "nimalo", high: "potpuno" },
      { id: "transport", type: "scale", text: "Koliko je lako snaći se javnim prevozom?", low: "veoma teško", high: "veoma lako" },
      {
        id: "dinner",
        type: "choice",
        text: "Prosečna cena večere za dvoje u lokalnoj kafani",
        options: ["do 20 €", "20–40 €", "40–60 €", "preko 60 €"],
      },
      {
        id: "missed",
        type: "choice",
        text: "Šta turisti najčešće propuste?",
        options: ["lokalnu hranu", "noćni život", "istoriju", "prirodu", "umetnost i kulturu"],
      },
      { id: "gem", type: "text", text: "Jedno mesto koje bi svaki posetilac trebalo da vidi (opciono)" },
    ],
  },
  {
    id: "season",
    title: "Sezona i događaji",
    emoji: "📅",
    description: "Kada i zašto dolaziti u tvoj grad?",
    questions: [
      { id: "bestSeason", type: "choice", text: "Najbolje doba godine za posetu", options: ["proleće", "leto", "jesen", "zima"] },
      { id: "welcome", type: "scale", text: "Koliko su turisti dobrodošli kod lokalnog stanovništva?", low: "slabo", high: "izuzetno" },
      {
        id: "problem",
        type: "choice",
        text: "Najveći problem za turiste",
        options: ["jezička barijera", "prevoz", "cene", "manjak informacija", "bezbednost"],
      },
      {
        id: "events",
        type: "choice",
        text: "Koja vrsta događaja najviše privlači posetioce?",
        options: ["muzički festivali", "gastro događaji", "sport", "kulturni događaji", "verski praznici i tradicija"],
      },
    ],
  },
];

export function getSurvey(id: string) {
  return SURVEYS.find((s) => s.id === id) ?? null;
}

/** Validates raw form answers against the survey definition. Returns null if invalid. */
export function validateAnswers(survey: Survey, raw: Record<string, unknown>): Record<string, string | number> | null {
  const out: Record<string, string | number> = {};
  for (const q of survey.questions) {
    const v = raw[q.id];
    if (q.type === "scale") {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1 || n > 5) return null;
      out[q.id] = n;
    } else if (q.type === "choice") {
      if (typeof v !== "string" || !q.options.includes(v)) return null;
      out[q.id] = v;
    } else {
      const t = typeof v === "string" ? v.trim().slice(0, 300) : "";
      if (t) out[q.id] = t;
    }
  }
  return out;
}
