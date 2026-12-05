"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "../actions/auth";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="h1 mb-6">Prijava</h1>
      <form action={action} className="card space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Lozinka</label>
          <input id="password" name="password" type="password" required className="input" autoComplete="current-password" />
        </div>
        {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
        <button className="btn-primary w-full" disabled={pending}>{pending ? "Prijavljivanje…" : "Prijavi se"}</button>
        <p className="text-center text-sm text-muted">
          Nemaš nalog? <Link href="/register" className="text-brand underline">Registruj se</Link>
        </p>
      </form>
    </div>
  );
}
