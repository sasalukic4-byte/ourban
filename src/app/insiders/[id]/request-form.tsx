"use client";

import { useActionState, useState } from "react";
import { createMeetup } from "@/app/actions/meetups";
import { useT } from "@/i18n/client";
import { DIMENSIONS, MEETUP_STYLES } from "@/lib/matching";
import { MIN_INTRO_CHARS, introValid } from "@/lib/rules";
import type { TKey } from "@/i18n/dictionaries";
import { FormError, FormMessage } from "@/components/form-message";

export function RequestForm({
  insiderId,
  languages,
  minDate,
  maxDate,
  availableDays,
  defaultTopic,
  defaultStyle,
  maxGroup = 4,
}: {
  insiderId: string;
  languages: string[];
  minDate: string;
  maxDate?: string;
  availableDays: number[] | null;
  defaultTopic: string;
  defaultStyle: string;
  /** 4, or 6 with a group City Pass */
  maxGroup?: number;
}) {
  const { t } = useT();
  const [state, action, pending] = useActionState(createMeetup, undefined);
  const [message, setMessage] = useState("");
  const [date, setDate] = useState("");
  const dayOk = !date || !availableDays || availableDays.includes(new Date(`${date}T12:00:00`).getDay());
  const dayNames = availableDays?.map((d) => t(`golocal.profile.days.${d}` as TKey)).join(", ");

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="insiderId" value={insiderId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="date">{t("golocal.request.date")}</label>
          <input id="date" name="date" type="date" required min={minDate} max={maxDate} value={date} onChange={(e) => setDate(e.target.value)} className="input" />
          {dayNames &&
            (dayOk ? (
              <p className="mt-1 text-xs text-muted">{t("golocal.request.dateHint", { days: dayNames })}</p>
            ) : (
              <FormError className="mt-1 text-xs">{t("golocal.request.dateHint", { days: dayNames })}</FormError>
            ))}
        </div>
        <div>
          <label className="label" htmlFor="language">{t("golocal.request.language")}</label>
          <select id="language" name="language" className="input" defaultValue={languages[0]}>
            {languages.map((l) => (
              <option key={l} value={l}>{t(`common.lang.${l}` as TKey)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="style">{t("golocal.request.style")}</label>
          <select id="style" name="style" className="input" defaultValue={defaultStyle}>
            {MEETUP_STYLES.map((s) => (
              <option key={s} value={s}>{t(`common.style.${s}`)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="topic">{t("golocal.request.topic")}</label>
          <select id="topic" name="topic" className="input" defaultValue={defaultTopic}>
            {DIMENSIONS.map((d) => (
              <option key={d} value={d}>{t(`common.cat.${d}`)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="groupSize">{t("golocal.request.group")}</label>
          <select id="groupSize" name="groupSize" className="input" defaultValue="1">
            {Array.from({ length: maxGroup }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted">{maxGroup > 4 ? t("golocal.request.groupPass") : t("golocal.request.groupHint")}</p>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="message">{t("golocal.request.message")}</label>
        <textarea id="message" name="message" required maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} className="input min-h-28" />
        {message && !introValid(message) ? (
          <FormMessage tone="warning" className="mt-1 text-xs">
            {t("golocal.request.messageHint")} (<span className="tabular">{message.trim().length}/{MIN_INTRO_CHARS}+</span>)
          </FormMessage>
        ) : (
          <p className="mt-1 text-xs text-muted">
            {t("golocal.request.messageHint")} (<span className="tabular">{message.trim().length}/{MIN_INTRO_CHARS}+</span>)
          </p>
        )}
      </div>
      {state?.error && <FormError>{state.error}</FormError>}
      <button className="btn-primary w-full" disabled={pending || !dayOk}>{t("golocal.request.submit")}</button>
    </form>
  );
}
