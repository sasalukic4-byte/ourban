"use client";

import { useActionState, useState } from "react";
import { verifyIdentity, verifyPhone } from "../actions/profile";
import { useT } from "@/i18n/client";
import { DEMO_SMS_CODE } from "@/lib/rules";

export function PhoneForm({ defaultPhone }: { defaultPhone: string }) {
  const [state, action, pending] = useActionState(verifyPhone, undefined);
  const [sent, setSent] = useState(false);
  const { t } = useT();
  return (
    <form action={action} className="card space-y-3">
      <h2 className="h2">{t("verify.phoneTitle")}</h2>
      <div>
        <label className="label" htmlFor="phone">{t("verify.phoneLabel")}</label>
        <input id="phone" name="phone" defaultValue={defaultPhone} required className="input" autoComplete="tel" placeholder="+381 64 123 4567" />
        <p className="mt-1 text-xs text-muted">{t("verify.phoneHint")}</p>
      </div>
      {!sent ? (
        <button type="button" className="btn-ghost" onClick={() => setSent(true)}>{t("verify.sendCode")}</button>
      ) : (
        <>
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">📱 {t("verify.demoCode", { code: DEMO_SMS_CODE })}</p>
          <div>
            <label className="label" htmlFor="code">{t("verify.codeLabel")}</label>
            <input id="code" name="code" required inputMode="numeric" className="input w-40 tracking-widest" autoComplete="one-time-code" />
          </div>
          <button className="btn-primary" disabled={pending}>{t("verify.confirmPhone")}</button>
        </>
      )}
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}

export function IdentityForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(verifyIdentity, undefined);
  const { t } = useT();
  const rows = [
    ["whatTitle", "what"],
    ["whoTitle", "who"],
    ["keepTitle", "keep"],
    ["lawTitle", "law"],
  ] as const;
  return (
    <form action={action} className="card space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <h2 className="h2">{t("verify.identityTitle")}</h2>
        <p className="text-sm text-muted">{t("verify.identityIntro")}</p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {rows.map(([title, body]) => (
          <div key={title} className="rounded-xl bg-cream p-3">
            <dt className="text-sm font-semibold">{t(`verify.${title}`)}</dt>
            <dd className="text-sm text-muted">{t(`verify.${body}`)}</dd>
          </div>
        ))}
      </dl>
      <label className="flex cursor-pointer items-start gap-2 text-sm">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>{t("verify.consent")}</span>
      </label>
      <label className="flex cursor-pointer items-start gap-2 text-sm">
        <input type="checkbox" name="adult" required className="mt-1" />
        <span>{t("verify.adult")}</span>
      </label>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-ok" disabled={pending}>{t("verify.startCheck")}</button>
      <p className="text-xs text-muted">{t("verify.simulated")}</p>
    </form>
  );
}
