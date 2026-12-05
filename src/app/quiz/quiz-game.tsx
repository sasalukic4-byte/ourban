"use client";

import { useActionState, useState } from "react";
import { saveQuiz } from "../actions/auth";
import { QUIZ, LANGUAGE_LABELS } from "@/lib/matching";

type Props = {
  role: "TOURIST" | "LOCAL";
  name: string;
  initialLanguages: string[];
  initialBio: string;
};

export function QuizGame({ role, name, initialLanguages, initialBio }: Props) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, "a" | "b">>({});
  const [languages, setLanguages] = useState<string[]>(initialLanguages.length ? initialLanguages : ["en"]);
  const [bio, setBio] = useState(initialBio);
  const [state, action, pending] = useActionState(saveQuiz, undefined);

  const done = step >= QUIZ.length;
  const q = QUIZ[Math.min(step, QUIZ.length - 1)];

  function pick(choice: "a" | "b") {
    setAnswers((prev) => ({ ...prev, [q.id]: choice }));
    setStep((s) => s + 1);
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6">
        <p className="text-sm text-muted">Zdravo {name} 👋</p>
        <h1 className="h1">{role === "LOCAL" ? "Kakav si ti domaćin?" : "Kakav si ti putnik?"}</h1>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-line">
          <div
            className="h-full bg-brand transition-all duration-300"
            style={{ width: `${(Math.min(step, QUIZ.length) / (QUIZ.length + 1)) * 100}%` }}
          />
        </div>
      </div>

      {!done ? (
        <div key={q.id} className="space-y-4">
          <p className="text-center text-lg font-semibold">
            {step + 1}/{QUIZ.length} · {q.prompt}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {(["a", "b"] as const).map((c) => (
              <button
                key={c}
                onClick={() => pick(c)}
                className="card flex cursor-pointer flex-col items-center gap-3 py-10 text-center transition hover:-translate-y-1 hover:border-brand hover:shadow-lg"
              >
                <span className="text-5xl">{q[c].emoji}</span>
                <span className="font-semibold">{q[c].label}</span>
              </button>
            ))}
          </div>
          {step > 0 && (
            <button onClick={() => setStep((s) => s - 1)} className="text-sm text-muted underline cursor-pointer">
              ← nazad
            </button>
          )}
        </div>
      ) : (
        <form action={action} className="card space-y-5">
          <input type="hidden" name="payload" value={JSON.stringify({ answers, languages, bio })} />
          <div>
            <p className="label">Kojim jezicima pričaš?</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(LANGUAGE_LABELS).map(([code, label]) => {
                const on = languages.includes(code);
                return (
                  <button
                    type="button"
                    key={code}
                    onClick={() => setLanguages((l) => (on ? l.filter((x) => x !== code) : [...l, code]))}
                    className={`rounded-full border px-3 py-1.5 text-sm cursor-pointer ${on ? "border-brand bg-brand text-white" : "border-line bg-white"}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="bio">
              {role === "LOCAL" ? "Predstavi se gostima (šta voliš da pokažeš?)" : "Par reči o sebi i putovanju (opciono)"}
            </label>
            <textarea id="bio" className="input min-h-24" maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>
          {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setStep(QUIZ.length - 1)} className="text-sm text-muted underline cursor-pointer">
              ← nazad
            </button>
            <button className="btn-primary" disabled={pending || languages.length === 0}>
              {pending ? "Računam poklapanja…" : role === "LOCAL" ? "Sačuvaj profil" : "Pokaži mi moje lokalce →"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
