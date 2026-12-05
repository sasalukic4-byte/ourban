"use client";

import { useActionState } from "react";
import { updateProfile } from "../actions/profile";
import { useT } from "@/i18n/client";

type Values = {
  bio: string;
  phone: string;
  trustedContact: string;
  gender: string;
  videoIntroUrl: string;
  dataConsent: boolean;
  acceptsNewExplorers: boolean;
  allowTwinSuggestion: boolean;
  acceptsDocOnly: boolean;
  freeThisWeekend: boolean;
  linkedProfile: boolean;
};

export function ProfileForm({ role, values }: { role: string; values: Values }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  const { t } = useT();
  const meets = role === "EXPLORER" || role === "INSIDER";

  return (
    <form action={action} className="card space-y-4">
      <div>
        <label className="label" htmlFor="bio">{t("profile.bio")}</label>
        <textarea id="bio" name="bio" defaultValue={values.bio} maxLength={400} className="input min-h-24" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="phone">{t("profile.phone")}</label>
          <input id="phone" name="phone" defaultValue={values.phone} className="input" autoComplete="tel" />
          <p className="mt-1 text-xs text-muted">{t("profile.phoneHint")}</p>
        </div>
        {meets && (
          <div>
            <label className="label" htmlFor="trustedContact">{t("profile.trusted")}</label>
            <input id="trustedContact" name="trustedContact" defaultValue={values.trustedContact} className="input" />
            <p className="mt-1 text-xs text-muted">{t("profile.trustedHint")}</p>
          </div>
        )}
      </div>
      {meets && (
        <div>
          <label className="label" htmlFor="gender">{t("profile.gender")}</label>
          <select id="gender" name="gender" defaultValue={values.gender} className="input w-auto">
            <option value="">{t("profile.genderNone")}</option>
            <option value="F">{t("profile.genderF")}</option>
            <option value="M">{t("profile.genderM")}</option>
            <option value="X">{t("profile.genderX")}</option>
          </select>
          <p className="mt-1 text-xs text-muted">{t("profile.genderHint")}</p>
        </div>
      )}
      {role === "INSIDER" && (
        <>
          <div>
            <label className="label" htmlFor="videoIntroUrl">{t("profile.video")}</label>
            <input id="videoIntroUrl" name="videoIntroUrl" type="url" defaultValue={values.videoIntroUrl} className="input" placeholder="https://" />
            <p className="mt-1 text-xs text-muted">{t("profile.videoHint")}</p>
          </div>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" name="acceptsNewExplorers" defaultChecked={values.acceptsNewExplorers} className="mt-1" />
            <span>{t("profile.acceptsNew")}</span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" name="allowTwinSuggestion" defaultChecked={values.allowTwinSuggestion} className="mt-1" />
            <span>{t("profile.allowTwin")}</span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" name="freeThisWeekend" defaultChecked={values.freeThisWeekend} className="mt-1" />
            <span>{t("profile.freeWeekend")}</span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" name="acceptsDocOnly" defaultChecked={values.acceptsDocOnly} className="mt-1" />
            <span>
              {t("profile.acceptsDocOnly")}
              <span className="block text-xs text-muted">{t("profile.acceptsDocOnlyHint")}</span>
            </span>
          </label>
        </>
      )}
      {role === "EXPLORER" && (
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <input type="checkbox" name="linkedProfile" defaultChecked={values.linkedProfile} className="mt-1" />
          <span>
            {t("profile.linked")}
            <span className="block text-xs text-muted">{t("profile.linkedHint")}</span>
          </span>
        </label>
      )}
      <label className="flex cursor-pointer items-start gap-2 text-xs text-muted">
        <input type="checkbox" name="dataConsent" defaultChecked={values.dataConsent} className="mt-0.5" />
        <span>{t("profile.consent")}</span>
      </label>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="text-sm text-ok">{t("common.saved")}</p>}
      <button className="btn-primary" disabled={pending}>{t("profile.save")}</button>
    </form>
  );
}
