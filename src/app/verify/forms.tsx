"use client";

import { useActionState, useState } from "react";
import { verifyIdentity, verifyPhone } from "../actions/profile";
import { useT } from "@/i18n/client";
import { DEMO_SMS_CODE } from "@/lib/rules";
import { FormError } from "@/components/form-message";
import { Notice } from "@/components/ui";

export function PhoneForm({ defaultPhone }: { defaultPhone: string }) {
  const [state, action, pending] = useActionState(verifyPhone, undefined);
  const [sent, setSent] = useState(false);
  const { t } = useT();
  return (
    <form action={action} className="appear max-w-xl space-y-4 border-t border-line pt-8">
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
          <Notice tone="info">{t("verify.demoCode", { code: DEMO_SMS_CODE })}</Notice>
          <div>
            <label className="label" htmlFor="code">{t("verify.codeLabel")}</label>
            <input id="code" name="code" required inputMode="numeric" className="input tabular w-40 tracking-widest" autoComplete="one-time-code" />
          </div>
          <button className="btn-primary" disabled={pending}>{t("verify.confirmPhone")}</button>
        </>
      )}
      {state?.error && <FormError>{state.error}</FormError>}
    </form>
  );
}

const PATHS = [
  { id: "A", title: "verify.pathA", text: "verify.pathAText" },
  { id: "B", title: "verify.pathB", text: "verify.pathBText" },
  { id: "DOC", title: "verify.pathDoc", text: "verify.pathDocText" },
] as const;
type PathId = (typeof PATHS)[number]["id"];

/** Same list the server action accepts (actions/profile.ts). */
const COUNTRIES = ["RS", "BA", "ME", "HR", "MK", "SI", "DE", "AT", "FR", "IT", "ES", "NL", "GB", "US", "OTHER"] as const;

function countryName(code: string, lang: string) {
  try {
    return new Intl.DisplayNames([lang === "sr" ? "sr-Latn" : "en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function IdentityForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(verifyIdentity, undefined);
  const [path, setPath] = useState<PathId>("A");
  const { t, lang } = useT();
  return (
    <form action={action} className="appear max-w-xl space-y-5 border-t border-line pt-8">
      <input type="hidden" name="next" value={next} />
      <div>
        <h2 className="h2">{t("verify.identityTitle")}</h2>
        <p className="text-sm text-muted">{t("verify.law")}</p>
      </div>
      <label className="flex min-h-11 cursor-pointer items-start gap-2 text-sm">
        <input type="checkbox" name="adult" required className="mt-1" />
        <span>{t("verify.adult")}</span>
      </label>

      <fieldset className="space-y-2">
        <legend className="h2">{t("verify.pathsTitle")}</legend>
        {PATHS.map((p) => (
          <label key={p.id} className={`flex cursor-pointer items-start gap-3 rounded-lg p-4 text-sm transition-colors ${path === p.id ? "bg-brand-tint" : "bg-raised hover:bg-brand-tint"}`}>
            <input type="radio" name="path" value={p.id} checked={path === p.id} onChange={() => setPath(p.id)} className="mt-1" />
            <span className="space-y-0.5">
              <span className="flex flex-wrap items-center gap-2 font-semibold">
                {t(p.title)}
                {p.id !== "B" && <span className="chip">{t("verify.sandbox")}</span>}
              </span>
              <span className="block text-muted">{t(p.text)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {path !== "B" ? (
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="docCountry">{t("verify.docCountry")}</label>
            <select id="docCountry" name="docCountry" required defaultValue="" className="input w-auto">
              <option value="" disabled>{t("verify.docCountryPick")}</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>{c === "OTHER" ? t("verify.countryOther") : countryName(c, lang)}</option>
              ))}
            </select>
          </div>
          <label className="flex min-h-11 cursor-pointer items-start gap-2 text-xs text-muted">
            <input type="checkbox" name="simulateMinor" className="mt-0.5" />
            <span>{t("verify.simulateMinor")}</span>
          </label>
        </div>
      ) : (
        <Notice tone="info">{t("verify.callDemo")}</Notice>
      )}

      {state?.error && <FormError>{state.error}</FormError>}
      <p className="text-xs text-muted">{t("verify.consentNote")}</p>
      <button className="btn-primary" disabled={pending}>{t("verify.startCheck")}</button>
      <p className="text-xs text-muted">{t("verify.simulated")}</p>
    </form>
  );
}
