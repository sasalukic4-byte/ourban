"use client";

import { useActionState } from "react";
import { updateProfile } from "../actions/host";

export function ProfileForm({ bio, phone }: { bio: string; phone: string }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="card space-y-3">
      <div>
        <label className="label" htmlFor="bio">O meni</label>
        <textarea id="bio" name="bio" defaultValue={bio} maxLength={400} className="input min-h-24" />
      </div>
      <div>
        <label className="label" htmlFor="phone">Telefon (privatno, deli se tek posle plaćene ture)</label>
        <input id="phone" name="phone" defaultValue={phone} className="input" autoComplete="tel" />
      </div>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state && !state.error && <p className="text-sm text-ok">Sačuvano.</p>}
      <button className="btn-primary" disabled={pending}>Sačuvaj</button>
    </form>
  );
}
