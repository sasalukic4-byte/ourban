"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "../actions/auth";
import { useT } from "@/i18n/client";
import { FormError } from "@/components/form-message";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);
  const { t } = useT();
  return (
    <div className="appear mx-auto max-w-sm space-y-8 pt-6">
      <h1 className="h1">{t("auth.loginTitle")}</h1>
      <form action={action} className="space-y-5">
        <div>
          <label className="label" htmlFor="email">{t("auth.email")}</label>
          <input id="email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">{t("auth.password")}</label>
          <input id="password" name="password" type="password" required className="input" autoComplete="current-password" />
        </div>
        {state?.error && <FormError>{state.error}</FormError>}
        <button className="btn-primary w-full" disabled={pending}>{t("auth.submitLogin")}</button>
        <p className="text-center text-sm text-muted">
          {t("auth.noAccount")} <Link href="/register" className="text-brand underline">{t("common.nav.register")}</Link>
        </p>
      </form>
    </div>
  );
}
