"use client";

import { useActionState, useState, type ReactNode } from "react";
import { saveQuiz } from "../actions/auth";
import { useT } from "@/i18n/client";
import type { TKey } from "@/i18n/dictionaries";
import {
  DIMENSIONS,
  GROUP_SIZES,
  LANGUAGES,
  MEETUP_STYLES,
  emptyInterests,
  type GroupSize,
  type Interests,
  type MeetupStyle,
  type Profile,
} from "@/lib/matching";
import { FormError } from "@/components/form-message";

type Initial = { profile: Profile | null; languages: string[]; tripStart: string; tripEnd: string; neighborhood: string };

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/** 1-5 scales are asked as three plain options (1, 3, 5); older answers snap to the nearest one. */
const snap = (v: number) => (v <= 2 ? 1 : v >= 4 ? 5 : 3);

/** Picked interests count fully. An interest someone rated earlier keeps its rating while it stays picked. */
const PICKED = 3;

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`min-h-11 cursor-pointer rounded-pill border px-4 py-2 text-sm transition ${on ? "border-brand bg-brand text-on-brand" : "border-line bg-raised text-ink hover:border-brand"}`}
    >
      {children}
    </button>
  );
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
  const [tempo, setTempo] = useState(snap(p?.tempo ?? 3));
  const [timeOfDay, setTimeOfDay] = useState(snap(p?.timeOfDay ?? 3));
  const [budget, setBudget] = useState(p?.budget ?? 2);
  const [classicHidden, setClassicHidden] = useState(snap(p?.classicHidden ?? 3));
  const [spontaneity, setSpontaneity] = useState(snap(p?.spontaneity ?? 3));
  const [styles, setStyles] = useState<MeetupStyle[]>(p?.styles ?? []);
  const [group, setGroup] = useState<GroupSize>(p?.group ?? "solo");

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const anyStyle = styles.length === MEETUP_STYLES.length;

  const canNext = [
    languages.length > 0 && (role === "EXPLORER" ? !!tripStart && !!tripEnd && tripEnd >= tripStart : !!neighborhood),
    DIMENSIONS.some((d) => interests[d] > 0),
    true,
    styles.length > 0,
  ][step];

  const payload = JSON.stringify({ languages, tripStart, tripEnd, neighborhood, interests, tempo, timeOfDay, budget, styles, group, classicHidden, spontaneity });

  /** One row of three options: label on the left, choices on the right. */
  const row = (label: TKey, value: number, set: (n: number) => void, options: [number, TKey][]) => (
    <div className="grid gap-2 sm:grid-cols-[9rem_1fr] sm:items-center">
      <span className="text-sm font-medium">{t(label)}</span>
      <div className="grid grid-cols-3 gap-1 rounded-md border border-line bg-surface p-1">
        {options.map(([n, key]) => (
          <button
            type="button"
            key={n}
            onClick={() => set(n)}
            aria-pressed={value === n}
            className={`min-h-11 cursor-pointer rounded-sm px-2 py-2 text-sm transition ${value === n ? "bg-raised font-semibold text-ink ring-1 ring-brand" : "text-muted hover:text-ink"}`}
          >
            {t(key)}
          </button>
        ))}
      </div>
    </div>
  );

  const cards: { title: string; hint?: string; body: ReactNode }[] = [
    {
      title: t("quiz.languages"),
      hint: t("quiz.languagesHint"),
      body: (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <Chip key={l} on={languages.includes(l)} onClick={() => setLanguages(toggle(languages, l))}>
                {t(`common.lang.${l}`)}
              </Chip>
            ))}
          </div>
          {role === "EXPLORER" ? (
            <div>
              <div className="mb-2 font-semibold">{t("quiz.dates")}</div>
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
            </div>
          ) : (
            <div>
              <div className="mb-2 font-semibold">{t("quiz.area")}</div>
              <div className="flex flex-wrap gap-2">
                {areas.map((a) => (
                  <Chip key={a} on={neighborhood === a} onClick={() => setNeighborhood(a)}>
                    {a}
                  </Chip>
                ))}
              </div>
            </div>
          )}
        </div>
      ),
    },
    {
      title: role === "EXPLORER" ? t("quiz.interestsExplorer") : t("quiz.interestsInsider"),
      hint: t("quiz.interestsHint"),
      body: (
        <div className="flex flex-wrap gap-2">
          {DIMENSIONS.map((d) => {
            const on = interests[d] > 0;
            return (
              <Chip key={d} on={on} onClick={() => setInterests({ ...interests, [d]: on ? 0 : PICKED })}>
                {t(`common.cat.${d}`)}
              </Chip>
            );
          })}
        </div>
      ),
    },
    {
      title: t("quiz.aboutYou"),
      body: (
        <div className="space-y-4">
          {row("quiz.tempo", tempo, setTempo, [[1, "quiz.tempo1"], [3, "quiz.tempo3"], [5, "quiz.tempo5"]])}
          {row("quiz.timeOfDay", timeOfDay, setTimeOfDay, [[1, "quiz.time1"], [3, "quiz.time3"], [5, "quiz.time5"]])}
          {row("quiz.budget", budget, setBudget, [[1, "quiz.budget1"], [2, "quiz.budget2"], [3, "quiz.budget3"]])}
          {row("quiz.classicHidden", classicHidden, setClassicHidden, [[1, "quiz.classic1"], [3, "quiz.classic3"], [5, "quiz.classic5"]])}
          {row("quiz.spontaneity", spontaneity, setSpontaneity, [[1, "quiz.spont1"], [3, "quiz.spont3"], [5, "quiz.spont5"]])}
        </div>
      ),
    },
    {
      title: t("quiz.styles"),
      hint: t("quiz.stylesHint"),
      body: (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {MEETUP_STYLES.map((s) => (
              <Chip key={s} on={!anyStyle && styles.includes(s)} onClick={() => setStyles(anyStyle ? [s] : toggle(styles, s))}>
                {t(`common.style.${s}`)}
              </Chip>
            ))}
            <Chip on={anyStyle} onClick={() => setStyles(anyStyle ? [] : [...MEETUP_STYLES])}>
              {t("quiz.anyStyle")}
            </Chip>
          </div>
          <div>
            <div className="mb-2 font-semibold">{t("quiz.group")}</div>
            <div className="flex flex-wrap gap-2">
              {GROUP_SIZES.map((g) => (
                <Chip key={g} on={group === g} onClick={() => setGroup(g)}>
                  {t(`common.group.${g}`)}
                </Chip>
              ))}
            </div>
          </div>
        </div>
      ),
    },
  ];

  const card = cards[step];
  const last = step === cards.length - 1;

  return (
    <div className="mx-auto max-w-xl space-y-10">
      <header className="appear space-y-2">
        <h1 className="h1">{t("quiz.title")}</h1>
        <p className="text-muted">{t("quiz.subtitle")}</p>
      </header>
      <div className="h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-brand transition-all" style={{ width: `${((step + 1) / cards.length) * 100}%` }} />
      </div>
      <form action={action} className="appear space-y-6" key={step}>
        <input type="hidden" name="payload" value={payload} />
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="h2">{card.title}</h2>
          <span className="text-xs text-muted">{t("quiz.card", { n: step + 1, total: cards.length })}</span>
        </div>
        {card.hint && <p className="-mt-3 text-sm text-muted">{card.hint}</p>}
        {card.body}
        {state?.error && <FormError>{state.error}</FormError>}
        <div className="flex justify-between border-t border-line pt-6">
          <button type="button" className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
            {t("quiz.back")}
          </button>
          {last ? (
            <button className="btn-primary" disabled={pending || !canNext}>{t("quiz.finish")}</button>
          ) : (
            <button type="button" className="btn-primary" disabled={!canNext} onClick={() => setStep(step + 1)}>
              {t("quiz.next")}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
