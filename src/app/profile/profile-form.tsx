"use client";

import { useActionState } from "react";
import { updateProfile } from "../actions/host";

export function ProfileForm({ bio, phone, dataConsent }: { bio: string; phone: string; dataConsent: boolean }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="card space-y-3">
      <div>
        <label className="label" htmlFor="bio">O meni</label>
        <textarea id="bio" name="bio" defaultValue={bio} maxLength={400} className="input min-h-24" />
      </div>
      <div>
        <label className="label" htmlFor="phone">Telefon (privatno, deli se tek kada je zahtev prihvaćen)</label>
        <input id="phone" name="phone" defaultValue={phone} className="input" autoComplete="tel" />
      </div>
      <label className="flex cursor-pointer items-start gap-2 text-xs text-muted">
        <input type="checkbox" name="dataConsent" defaultChecked={dataConsent} className="mt-0.5" />
        <span>Dozvoljavam anonimnu, zbirnu upotrebu mojih podataka u izveštajima za partnere. Mogu da povučem u bilo kom trenutku.</span>
      </label>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state && !state.error && <p className="text-sm text-ok">Sačuvano.</p>}
      <button className="btn-primary" disabled={pending}>Sačuvaj</button>
    </form>
  );
}
