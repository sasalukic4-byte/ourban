"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitQuestionnaire } from "../../../actions/insider";
import { useT } from "@/i18n/client";
import type { Questionnaire } from "@/lib/questionnaires";
import { FormError, FormOk } from "@/components/form-message";

export function QuestionnaireForm({ questionnaire: q }: { questionnaire: Questionnaire }) {
  const { t, lang } = useT();
  const [state, action, pending] = useActionState(submitQuestionnaire, undefined);

  if (state?.ok) {
    return (
      <div className="card space-y-3">
        <FormOk>{t("insider.q.sent")}</FormOk>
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
                  <span className="tabular flex h-11 w-11 items-center justify-center rounded-pill border border-line bg-raised text-sm text-ink peer-checked:border-brand peer-checked:bg-brand peer-checked:text-on-brand">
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
                  <span className="inline-flex min-h-11 items-center rounded-pill border border-line bg-raised px-4 text-sm text-ink peer-checked:border-brand peer-checked:bg-brand-tint peer-checked:font-semibold peer-checked:text-on-brand-tint">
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
      {state?.error && <FormError>{state.error}</FormError>}
      <button className="btn-primary" disabled={pending}>{t("insider.q.submit")}</button>
    </form>
  );
}
