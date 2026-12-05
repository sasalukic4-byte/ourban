"use client";

import { useActionState } from "react";
import { reportUser } from "@/app/actions/safety";
import { useT } from "@/i18n/client";
import { FormError, FormOk } from "@/components/form-message";

const REASONS = ["unsafe", "harassment", "fake", "spam", "other"] as const;

/** Collapsible "Report" form for a profile or a single message. */
export function ReportForm({ targetId, meetupId, messageId, compact = false }: { targetId: string; meetupId?: string; messageId?: string; compact?: boolean }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(reportUser, undefined);
  return (
    <details className={compact ? "text-xs" : "text-sm"}>
      <summary className="flex min-h-11 cursor-pointer items-center text-muted underline hover:text-ink">{t("meetups.report.button")}</summary>
      {state?.ok ? (
        <FormOk className="mt-2">{t("meetups.report.done")}</FormOk>
      ) : (
        <form action={action} className="mt-2 space-y-2 rounded-lg border border-line bg-raised p-3">
          <input type="hidden" name="targetId" value={targetId} />
          {meetupId && <input type="hidden" name="meetupId" value={meetupId} />}
          {messageId && <input type="hidden" name="messageId" value={messageId} />}
          <label className="label">{t("meetups.report.reason")}</label>
          <select name="reason" className="input" defaultValue="unsafe">
            {REASONS.map((r) => (
              <option key={r} value={r}>
                {t(`meetups.report.reasons.${r}`)}
              </option>
            ))}
          </select>
          <textarea name="details" maxLength={1000} placeholder={t("meetups.report.details")} className="input min-h-16" />
          {state?.error && <FormError>{state.error}</FormError>}
          <button className="btn-ghost" disabled={pending}>
            {t("meetups.report.submit")}
          </button>
        </form>
      )}
    </details>
  );
}
