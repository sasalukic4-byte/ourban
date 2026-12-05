"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { register } from "../actions/auth";
import { CITIES } from "@/lib/cities";

export function RegisterForm({ initialRole }: { initialRole: "TOURIST" | "LOCAL" }) {
  const [state, action, pending] = useActionState(register, undefined);
  const [role, setRole] = useState(initialRole);

  return (
    <div className="mx-auto max-w-md">
      <h1 className="h1 mb-6">Napravi nalog</h1>
      <form action={action} className="card space-y-4">
        <input type="hidden" name="role" value={role} />
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { v: "TOURIST", e: "🎒", t: "Turista", d: "Tražim lokalca" },
              { v: "LOCAL", e: "🧭", t: "Lokalac", d: "Pokazujem grad" },
            ] as const
          ).map((o) => (
            <button
              type="button"
              key={o.v}
              onClick={() => setRole(o.v)}
              className={`rounded-xl border-2 p-3 text-left transition cursor-pointer ${role === o.v ? "border-brand bg-brand-soft" : "border-line bg-white"}`}
            >
              <div className="text-2xl">{o.e}</div>
              <div className="font-semibold">{o.t}</div>
              <div className="text-xs text-muted">{o.d}</div>
            </button>
          ))}
        </div>
        <div>
          <label className="label" htmlFor="name">Ime (prikazuje se drugima)</label>
          <input id="name" name="name" required className="input" autoComplete="given-name" />
        </div>
        {role === "TOURIST" && (
          <div>
            <label className="label" htmlFor="country">Odakle dolaziš? (opciono)</label>
            <input id="country" name="country" className="input" placeholder="npr. Nemačka" />
          </div>
        )}
        <div>
          <label className="label" htmlFor="city">{role === "LOCAL" ? "Grad u kom živiš" : "U koji grad putuješ?"}</label>
          <select id="city" name="city" className="input" defaultValue="Beograd">
            {CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Lozinka (min. 8 karaktera)</label>
          <input id="password" name="password" type="password" required minLength={8} className="input" autoComplete="new-password" />
        </div>
        <label className="flex cursor-pointer items-start gap-2 text-xs text-muted">
          <input type="checkbox" name="dataConsent" className="mt-0.5" />
          <span>
            (Opciono) Slažem se da se moji podaci koriste <b>anonimno i zbirno</b> u analizama koje delimo sa partnerima
            (npr. „60% posetilaca Niša voli hranu“). Nikada se ne dele imena, kontakti ni pojedinačni odgovori. Može se
            povući u profilu.
          </span>
        </label>
        {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
        <button className="btn-primary w-full" disabled={pending}>{pending ? "Pravim nalog…" : "Dalje: igra interesovanja →"}</button>
        <p className="text-xs text-muted">
          Tražimo samo ono što je potrebno za povezivanje. Email i telefon nikad nisu javni; kontakt se deli tek kada lokalac
          prihvati zahtev.
        </p>
        <p className="text-center text-sm text-muted">
          Već imaš nalog? <Link href="/login" className="text-brand underline">Prijavi se</Link>
        </p>
      </form>
    </div>
  );
}
