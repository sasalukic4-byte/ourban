"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { register } from "../actions/auth";
import { CITIES } from "@/lib/cities";
import { useT } from "@/i18n/client";
import { FormError } from "@/components/form-message";

type Role = "EXPLORER" | "INSIDER" | "PRO_GUIDE";
const LICENSE_KINDS = ["ORGANIZER", "INTERMEDIARY", "GUIDE"] as const;
type LicenseKind = (typeof LICENSE_KINDS)[number];
const ROLES: { v: Role }[] = [{ v: "EXPLORER" }, { v: "INSIDER" }, { v: "PRO_GUIDE" }];

export function RegisterForm({ initialRole }: { initialRole: Role }) {
  const [state, action, pending] = useActionState(register, undefined);
  const [role, setRole] = useState<Role>(initialRole);
  const [both, setBoth] = useState(false);
  const dual = both && role !== "PRO_GUIDE";
  const [licenseKind, setLicenseKind] = useState<LicenseKind>("ORGANIZER");
  const { t } = useT();

  return (
    <div className="appear mx-auto max-w-xl space-y-8 pt-6">
      <h1 className="h1">{t("auth.registerTitle")}</h1>
      <form action={action} className="space-y-5">
        <input type="hidden" name="role" value={role} />
        <div>
          <span className="label">{t("auth.iAm")}</span>
          <div className="grid grid-cols-3 gap-2">
            {ROLES.map((o) => (
              <button
                type="button"
                key={o.v}
                onClick={() => setRole(o.v)}
                aria-pressed={role === o.v}
                className={`min-h-11 cursor-pointer rounded-lg p-3 text-left transition-colors ${role === o.v ? "bg-brand text-on-brand" : "bg-raised hover:bg-brand-tint"}`}
              >
                <div className="font-semibold">{t(`common.roles.${o.v}`)}</div>
                <div className={`text-xs ${role === o.v ? "text-on-brand" : "text-muted"}`}>{t(`common.roleHint.${o.v}`)}</div>
              </button>
            ))}
          </div>
          {role !== "PRO_GUIDE" && (
            <label className="mt-3 flex min-h-11 cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" name="alsoOther" checked={both} onChange={(e) => setBoth(e.target.checked)} className="mt-1" />
              <span>
                <span className="font-semibold">{t(role === "EXPLORER" ? "auth.alsoInsider" : "auth.alsoExplorer")}</span>
                <span className="block text-xs text-muted">{t("auth.alsoHint")}</span>
              </span>
            </label>
          )}
        </div>
        <div>
          <label className="label" htmlFor="name">{t("auth.name")}</label>
          <input id="name" name="name" required className="input" autoComplete="given-name" />
          <p className="mt-1 text-xs text-muted">{t("auth.nameHint")}</p>
        </div>
        {role === "PRO_GUIDE" && (
          <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="agencyName">{t("auth.agencyName")}</label>
              <input id="agencyName" name="agencyName" required className="input" />
            </div>
            <div>
              <label className="label" htmlFor="licenseNo">{t("auth.licenseNo")}</label>
              <input id="licenseNo" name="licenseNo" required className="input" placeholder="OTP 123/2025" />
            </div>
            <div>
              <label className="label" htmlFor="licenseKind">{t("auth.licenseKind")}</label>
              <select
                id="licenseKind"
                name="licenseKind"
                className="input"
                value={licenseKind}
                onChange={(e) => setLicenseKind(e.target.value as LicenseKind)}
              >
                {LICENSE_KINDS.map((k) => (
                  <option key={k} value={k}>{t(`auth.licenseKinds.${k}`)}</option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted">{t(`auth.licenseKindHelp.${licenseKind}`)}</p>
            </div>
            <div>
              <label className="label" htmlFor="licenseExpiresAt">{t("auth.licenseExpiresAt")}</label>
              <input id="licenseExpiresAt" name="licenseExpiresAt" type="date" required className="input" />
            </div>
            <p className="text-xs text-muted sm:col-span-2">{t("auth.licenseHint")}</p>
          </div>
        )}
        {role === "EXPLORER" && (
          <div>
            <label className="label" htmlFor="country">{t("auth.country")}</label>
            <input id="country" name="country" className="input" autoComplete="country-name" />
          </div>
        )}
        <div>
          <label className="label" htmlFor="city">
            {role === "INSIDER" ? t("auth.cityInsider") : role === "PRO_GUIDE" ? t("auth.cityPro") : t("auth.cityExplorer")}
          </label>
          <select id="city" name="city" className="input" defaultValue="Beograd">
            {CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        {dual && (
          <div>
            <label className="label" htmlFor="otherCity">{t(role === "EXPLORER" ? "auth.otherCityInsider" : "auth.otherCityExplorer")}</label>
            <select id="otherCity" name="otherCity" className="input" defaultValue="Beograd">
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">{t("auth.email")}</label>
          <input id="email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">
            {t("auth.password")} <span className="font-normal text-muted">({t("auth.passwordHint")})</span>
          </label>
          <input id="password" name="password" type="password" required minLength={8} className="input" autoComplete="new-password" />
        </div>
        <label className="flex cursor-pointer items-start gap-2 text-xs">
          <input type="checkbox" name="privacyAck" required className="mt-0.5" />
          <span>
            {t("auth.privacyAck")} <Link href="/safety#privacy" className="underline" target="_blank">{t("common.nav.safety")}</Link>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-2 text-xs text-muted">
          <input type="checkbox" name="dataConsent" className="mt-0.5" />
          <span>({t("common.optional")}) {t("auth.dataConsent")}</span>
        </label>
        {state?.error && <FormError>{state.error}</FormError>}
        <button className="btn-primary w-full" disabled={pending}>{t("auth.submitRegister")} →</button>
        <p className="text-center text-sm text-muted">
          {t("auth.haveAccount")} <Link href="/login" className="text-brand underline">{t("common.nav.login")}</Link>
        </p>
      </form>
    </div>
  );
}
