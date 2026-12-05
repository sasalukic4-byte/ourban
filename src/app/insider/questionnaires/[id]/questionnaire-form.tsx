"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitQuestionnaire } from "../../../actions/insider";
import { useT } from "@/i18n/client";
import type { Questionnaire } from "@/lib/questionnaires";

export function QuestionnaireForm({ questionnaire: q }: { questionnaire: Questionnaire }) {
  const { t, lang } = useT();
  const [state, action, pending] = useActionState(submitQuestionnaire, undefined);

  if (state?.ok) {
    return (
      <div className="card space-y-3">
        <p className="text-ok">✔ {t("insider.q.sent")}</p>
        <Link href="/insider/questionnaires" className="btn-ghost">{t("insider.q.back")}</Link>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-5">
      <input type="hidden" name="questionnaireId" value={q.id} />
      {q.questions.map((question) => (
        <div key={question.id} className="space-y-2">
          <div className="label">{question.text[lang]}</div>
          {question.type === "scale" && (
            <div className="flex items-center gap-2 text-xs text-muted">
              <span>{question.low[lang]}</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="cursor-pointer">
                  <input type="radio" name={question.id} value={n} required className="peer sr-only" />
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-sm text-ink peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white">
                    {n}
                  </span>
                </label>
              ))}
              <span>{question.high[lang]}</span>
            </div>
          )}
          {question.type === "choice" && (
            <div className="flex flex-wrap gap-1.5">
              {question.options.map((o) => (
                <label key={o.id} className="cursor-pointer">
                  <input type="radio" name={question.id} value={o.id} required className="peer sr-only" />
                  <span className="inline-block rounded-full border border-line bg-white px-3 py-1 text-sm peer-checked:border-brand peer-checked:bg-brand-soft peer-checked:font-semibold">
                    {o.label[lang]}
                  </span>
                </label>
              ))}
            </div>
          )}
          {question.type === "text" && (
            <>
              <textarea name={question.id} required={question.required} minLength={question.required ? 20 : undefined} maxLength={500} className="input min-h-24" />
              <p className="text-xs text-muted">{t("insider.q.textHint")}</p>
            </>
          )}
        </div>
      ))}
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{t("insider.q.submit")}</button>
    </form>
  );
}
