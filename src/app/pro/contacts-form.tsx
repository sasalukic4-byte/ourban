"use client";

import { useActionState } from "react";
import { useT } from "@/i18n/client";
import { Notice } from "@/components/ui";
import { saveContacts } from "../actions/pro";

export function ContactsForm({ phone, website, instagram }: { phone: string; website: string; instagram: string }) {
  const { t } = useT();
  const [state, action, pending] = useActionState(saveContacts, undefined);
  return (
    <form action={action} className="appear space-y-4 border-t border-line pt-8">
      <h2 className="h2">{t("pro.contacts.title")}</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="phone">{t("pro.contacts.phone")}</label>
          <input id="phone" name="phone" defaultValue={phone} className="input" inputMode="tel" placeholder="+381 11 123 4567" />
        </div>
        <div>
          <label className="label" htmlFor="website">{t("pro.contacts.website")}</label>
          <input id="website" name="website" defaultValue={website} className="input" placeholder="example.rs" />
        </div>
        <div>
          <label className="label" htmlFor="instagram">{t("pro.contacts.instagram")}</label>
          <input id="instagram" name="instagram" defaultValue={instagram} className="input" placeholder="@agencija" />
        </div>
      </div>
      <p className="text-xs text-muted">{t("pro.contacts.note")}</p>
      {state?.error && <Notice tone="danger">{state.error}</Notice>}
      {state?.ok && <Notice tone="ok">{t("pro.contacts.saved")}</Notice>}
      <button className="btn-ghost" disabled={pending}>{t("pro.contacts.save")}</button>
    </form>
  );
}
