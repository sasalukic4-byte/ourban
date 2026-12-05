"use client";

import { useActionState } from "react";
import { submitSurvey } from "../actions/host";
import type { Survey } from "@/lib/surveys";

export function SurveyForm({ survey }: { survey: Survey }) {
  const [state, action, pending] = useActionState(submitSurvey, undefined);

  return (
    <form action={action} className="card space-y-5">
      <input type="hidden" name="surveyId" value={survey.id} />
      <div className="flex items-center gap-3">
        <span className="text-3xl">{survey.emoji}</span>
        <div>
          <div className="text-lg font-semibold">{survey.title}</div>
          <div className="text-sm text-muted">{survey.description}</div>
        </div>
      </div>
      {survey.questions.map((q) => (
        <fieldset key={q.id} className="space-y-2">
          <legend className="label">{q.text}</legend>
          {q.type === "scale" && (
            <div className="flex items-center gap-2 text-xs text-muted">
              <span>{q.low}</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="flex cursor-pointer flex-col items-center gap-0.5">
                  <input type="radio" name={q.id} value={n} required className="h-5 w-5 accent-[var(--color-brand)]" />
                  {n}
                </label>
              ))}
              <span>{q.high}</span>
            </div>
          )}
          {q.type === "choice" && (
            <div className="flex flex-wrap gap-2">
              {q.options.map((o) => (
                <label key={o} className="cursor-pointer">
                  <input type="radio" name={q.id} value={o} required className="peer sr-only" />
                  <span className="inline-block rounded-full border border-line bg-white px-3 py-1.5 text-sm peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white">
                    {o}
                  </span>
                </label>
              ))}
            </div>
          )}
          {q.type === "text" && <input name={q.id} className="input" maxLength={300} />}
        </fieldset>
      ))}
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Šaljem…" : "Pošalji anketu"}</button>
    </form>
  );
}
