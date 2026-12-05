"use client";

import { useActionState, useState } from "react";
import { createRequest } from "../../actions/booking";

type Exp = { id: string; title: string; price: number; maxGroup: number };

export function RequestForm({ experiences, minDate }: { experiences: Exp[]; minDate: string }) {
  const [state, action, pending] = useActionState(createRequest, undefined);
  const [expId, setExpId] = useState(experiences[0].id);
  const [group, setGroup] = useState(1);
  const exp = experiences.find((e) => e.id === expId)!;
  const tomorrow = minDate;

  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="label" htmlFor="experienceId">Tura</label>
        <select id="experienceId" name="experienceId" className="input" value={expId} onChange={(e) => setExpId(e.target.value)}>
          {experiences.map((e) => (
            <option key={e.id} value={e.id}>{e.title}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="date">Datum</label>
          <input id="date" name="date" type="date" min={tomorrow} defaultValue={tomorrow} required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="groupSize">Osoba</label>
          <input
            id="groupSize" name="groupSize" type="number" min={1} max={exp.maxGroup} value={group}
            onChange={(e) => setGroup(Number(e.target.value))} className="input"
          />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="note">Poruka domaćinu</label>
        <textarea id="note" name="note" className="input min-h-20" maxLength={500} placeholder="Ćao! Dolazim sa drugaricom, volimo…" />
      </div>
      <div className="flex justify-between rounded-xl bg-cream px-3 py-2 text-sm">
        <span>Ukupno</span>
        <b>{exp.price * (group || 1)} €</b>
      </div>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Šaljem…" : "Pošalji zahtev"}</button>
      <p className="text-xs text-muted">Ne plaćaš ništa dok domaćin ne prihvati. Kontakt podaci se razmenjuju tek posle plaćanja.</p>
    </form>
  );
}
