"use client";

import { useActionState, useEffect, useRef } from "react";
import { proposeMeetup, sendMessage, submitReview } from "@/app/actions/meetups";
import { useT } from "@/i18n/client";
import { SchematicMap, type MapPoint } from "@/components/schematic-map";
import { FormError } from "@/components/form-message";

/** Insider: time (8-23h), estimated end and a public place from the map. */
export function ProposeForm({
  meetupId,
  city,
  places,
  defaultDate,
  minDate,
}: {
  meetupId: string;
  city: string;
  places: MapPoint[];
  defaultDate: string;
  minDate: string;
}) {
  const { t } = useT();
  const [state, action, pending] = useActionState(proposeMeetup, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="meetupId" value={meetupId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="date">{t("meetups.propose.date")}</label>
          <input id="date" name="date" type="date" required min={minDate} defaultValue={defaultDate} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="start">{t("meetups.propose.start")}</label>
          <input id="start" name="start" type="time" required min="08:00" max="23:00" defaultValue="18:00" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="end">{t("meetups.propose.end")}</label>
          <input id="end" name="end" type="time" required defaultValue="20:00" className="input" />
        </div>
      </div>
      <p className="text-xs text-muted">{t("meetups.propose.hours")}</p>
      <div>
        <label className="label">{t("meetups.propose.place")}</label>
        <SchematicMap city={city} points={places} inputName="placeId" />
        <p className="mt-1 text-xs text-muted">{t("meetups.propose.placeHint")}</p>
      </div>
      {state?.error && <FormError>{state.error}</FormError>}
      <button className="btn-primary" disabled={pending}>{t("meetups.propose.submit")}</button>
    </form>
  );
}

export function ChatForm({ meetupId }: { meetupId: string }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(sendMessage, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-1">
      <input type="hidden" name="meetupId" value={meetupId} />
      <div className="flex gap-2">
        <input name="body" required maxLength={1000} placeholder={t("meetups.chat.placeholder")} className="input" autoComplete="off" />
        <button className="btn-secondary" disabled={pending}>{t("common.send")}</button>
      </div>
      {state?.error && <FormError>{state.error}</FormError>}
    </form>
  );
}

const CRITERIA = ["punctuality", "communication", "safety", "profileMatch"] as const;

export function ReviewForm({ meetupId }: { meetupId: string }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(submitReview, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="meetupId" value={meetupId} />
      {CRITERIA.map((c) => (
        <fieldset key={c} className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">{t(`meetups.review.criteria.${c}`)}</legend>
          <span className="w-44 text-sm">{t(`meetups.review.criteria.${c}`)}</span>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer">
              <input type="radio" name={c} value={n} required className="peer sr-only" />
              <span className="tabular flex h-11 w-11 items-center justify-center rounded-pill border border-line bg-raised text-sm text-ink peer-checked:border-brand peer-checked:bg-brand peer-checked:text-on-brand">
                {n}
              </span>
            </label>
          ))}
        </fieldset>
      ))}
      <textarea name="comment" maxLength={500} placeholder={t("meetups.review.comment")} className="input min-h-16" />
      <p className="text-xs text-muted">{t("meetups.review.hint")}</p>
      {state?.error && <FormError>{state.error}</FormError>}
      <button className="btn-primary" disabled={pending}>{t("meetups.review.submit")}</button>
    </form>
  );
}
