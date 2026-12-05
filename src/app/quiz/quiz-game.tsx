"use client";

import { useActionState, useState } from "react";
import { saveQuiz } from "../actions/auth";
import { useT } from "@/i18n/client";
import type { TKey } from "@/i18n/dictionaries";
import {
  DIMENSIONS,
  DIMENSION_EMOJI,
  GROUP_SIZES,
  LANGUAGES,
  MEETUP_STYLES,
  emptyInterests,
  type GroupSize,
  type Interests,
  type MeetupStyle,
  type Profile,
} from "@/lib/matching";

const STYLE_EMOJI: Record<MeetupStyle, string> = { walk: "🚶", coffee: "☕", bar: "🍸", activity: "🚴", streetfood: "🌯" };
const GROUP_EMOJI: Record<GroupSize, string> = { solo: "🙋", pair: "👫", group: "👨‍👩‍👧" };

type Initial = { profile: Profile | null; languages: string[]; tripStart: string; tripEnd: string; neighborhood: string };

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function QuizGame({ role, areas, initial }: { role: "EXPLORER" | "INSIDER"; areas: string[]; initial: Initial }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(saveQuiz, undefined);
  const p = initial.profile;
  const [step, setStep] = useState(0);
  const [languages, setLanguages] = useState<string[]>(initial.languages.length ? initial.languages : ["en"]);
  const [tripStart, setTripStart] = useState(initial.tripStart);
  const [tripEnd, setTripEnd] = useState(initial.tripEnd);
  const [neighborhood, setNeighborhood] = useState(initial.neighborhood);
  const [interests, setInterests] = useState<Interests>(p?.interests ?? emptyInterests());
  const [tempo, setTempo] = useState(p?.tempo ?? 3);
  const [timeOfDay, setTimeOfDay] = useState(p?.timeOfDay ?? 3);
  const [budget, setBudget] = useState(p?.budget ?? 2);
  const [styles, setStyles] = useState<MeetupStyle[]>(p?.styles ?? []);
  const [group, setGroup] = useState<GroupSize>(p?.group ?? "solo");
  const [classicHidden, setClassicHidden] = useState(p?.classicHidden ?? 3);
  const [spontaneity, setSpontaneity] = useState(p?.spontaneity ?? 3);

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const canNext = [
    languages.length > 0,
    role === "EXPLORER" ? !!tripStart && !!tripEnd && tripEnd >= tripStart : !!neighborhood,
    DIMENSIONS.some((d) => interests[d] > 0),
    true,
    true,
    true,
    styles.length > 0,
    true,
    true,
    true,
  ][step];

  const payload = JSON.stringify({ languages, tripStart, tripEnd, neighborhood, interests, tempo, timeOfDay, budget, styles, group, classicHidden, spontaneity });

  const scale = (value: number, set: (n: number) => void, low: TKey, high: TKey, max = 5) => (
    <div className="space-y-3">
      <div className="flex justify-between gap-2">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => set(n)}
            className={`h-12 flex-1 cursor-pointer rounded-xl border-2 text-lg font-bold transition ${value === n ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-brand"}`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-sm text-muted">
        <span>← {t(low)}</span>
        <span>{t(high)} →</span>
      </div>
    </div>
  );

  const cards: { title: string; hint?: string; body: React.ReactNode }[] = [
    {
      title: t("quiz.languages"),
      hint: t("quiz.languagesHint"),
      body: (
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <button
              type="button"
              key={l}
              onClick={() => setLanguages(toggle(languages, l))}
              className={`cursor-pointer rounded-full border-2 px-4 py-2 text-sm font-medium ${languages.includes(l) ? "border-brand bg-brand-soft" : "border-line bg-white"}`}
            >
              {t(`common.lang.${l}`)}
            </button>
          ))}
        </div>
      ),
    },
    role === "EXPLORER"
      ? {
          title: t("quiz.dates"),
          hint: t("quiz.datesHint"),
          body: (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="ts">{t("quiz.from")}</label>
                <input id="ts" type="date" min={todayIso()} value={tripStart} onChange={(e) => setTripStart(e.target.value)} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="te">{t("quiz.to")}</label>
                <input id="te" type="date" min={tripStart || todayIso()} value={tripEnd} onChange={(e) => setTripEnd(e.target.value)} className="input" />
              </div>
            </div>
          ),
        }
      : {
          title: t("quiz.area"),
          hint: t("quiz.areaHint"),
          body: (
            <div className="flex flex-wrap gap-2">
              {areas.map((a) => (
                <button
                  type="button"
                  key={a}
                  onClick={() => setNeighborhood(a)}
                  className={`cursor-pointer rounded-full border-2 px-4 py-2 text-sm ${neighborhood === a ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}
                >
                  📍 {a}
                </button>
              ))}
            </div>
          ),
        },
    {
      title: role === "EXPLORER" ? t("quiz.interestsExplorer") : t("quiz.interestsInsider"),
      hint: t("quiz.interestsHint"),
      body: (
        <div className="grid grid-cols-2 gap-2">
          {DIMENSIONS.map((d) => {
            const v = interests[d];
            return (
              <button
                type="button"
                key={d}
                onClick={() => setInterests({ ...interests, [d]: (v + 1) % 4 })}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 p-3 text-left transition ${v > 0 ? "border-brand bg-brand-soft" : "border-line bg-white"}`}
              >
                <span className="text-2xl">{DIMENSION_EMOJI[d]}</span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{t(`common.cat.${d}`)}</span>
                  <span className="text-xs text-muted">{t(`quiz.rate.${v as 0 | 1 | 2 | 3}`)}</span>
                </span>
                <span className="flex gap-0.5">
                  {[1, 2, 3].map((n) => (
                    <span key={n} className={`h-2 w-2 rounded-full ${n <= v ? "bg-brand" : "bg-line"}`} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      ),
    },
    { title: t("quiz.tempo"), body: scale(tempo, setTempo, "quiz.tempoLow", "quiz.tempoHigh") },
    { title: t("quiz.timeOfDay"), body: scale(timeOfDay, setTimeOfDay, "quiz.timeLow", "quiz.timeHigh") },
    {
      title: t("quiz.budget"),
      body: (
        <div className="grid grid-cols-3 gap-2">
          {([1, 2, 3] as const).map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => setBudget(n)}
              className={`cursor-pointer rounded-xl border-2 p-4 text-center ${budget === n ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}
            >
              <div className="text-2xl">{"💶".repeat(n)}</div>
              <div className="text-sm">{t(`quiz.budget${n}`)}</div>
            </button>
          ))}
        </div>
      ),
    },
    {
      title: t("quiz.styles"),
      hint: t("quiz.stylesHint"),
      body: (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {MEETUP_STYLES.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => setStyles(toggle(styles, s))}
              className={`cursor-pointer rounded-xl border-2 p-4 text-center ${styles.includes(s) ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}
            >
              <div className="text-2xl">{STYLE_EMOJI[s]}</div>
              <div className="text-sm">{t(`common.style.${s}`)}</div>
            </button>
          ))}
        </div>
      ),
    },
    {
      title: t("quiz.group"),
      body: (
        <div className="grid grid-cols-3 gap-2">
          {GROUP_SIZES.map((g) => (
            <button
              type="button"
              key={g}
              onClick={() => setGroup(g)}
              className={`cursor-pointer rounded-xl border-2 p-4 text-center ${group === g ? "border-brand bg-brand-soft font-semibold" : "border-line bg-white"}`}
            >
              <div className="text-2xl">{GROUP_EMOJI[g]}</div>
              <div className="text-sm">{t(`common.group.${g}`)}</div>
            </button>
          ))}
        </div>
      ),
    },
    { title: t("quiz.classicHidden"), body: scale(classicHidden, setClassicHidden, "quiz.classicLow", "quiz.classicHigh") },
    { title: t("quiz.spontaneity"), body: scale(spontaneity, setSpontaneity, "quiz.spontLow", "quiz.spontHigh") },
  ];

  const card = cards[step];
  const last = step === cards.length - 1;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="h1">{t("quiz.title")}</h1>
        <p className="text-muted">{t("quiz.subtitle")}</p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-brand transition-all" style={{ width: `${((step + 1) / cards.length) * 100}%` }} />
      </div>
      <form action={action} className="card min-h-80 space-y-5" key={step}>
        <input type="hidden" name="payload" value={payload} />
        <div className="text-xs font-semibold tracking-wide text-muted uppercase">{t("quiz.card", { n: step + 1 })}</div>
        <div>
          <h2 className="text-2xl font-bold">{card.title}</h2>
          {card.hint && <p className="text-sm text-muted">{card.hint}</p>}
        </div>
        {card.body}
        {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
        <div className="flex justify-between pt-2">
          <button type="button" className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
            ← {t("quiz.back")}
          </button>
          {last ? (
            <button className="btn-primary" disabled={pending || !canNext}>{t("quiz.finish")} ✨</button>
          ) : (
            <button type="button" className="btn-primary" disabled={!canNext} onClick={() => setStep(step + 1)}>
              {t("quiz.next")} →
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
