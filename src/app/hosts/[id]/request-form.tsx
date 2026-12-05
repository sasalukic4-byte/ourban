"use client";

import { useActionState, useState } from "react";
import { createRequest } from "../../actions/booking";

type Exp = { id: string; title: string; maxGroup: number };

export function RequestForm({ experiences, minDate }: { experiences: Exp[]; minDate: string }) {
  const [state, action, pending] = useActionState(createRequest, undefined);
  const [expId, setExpId] = useState(experiences[0].id);
  const exp = experiences.find((e) => e.id === expId)!;

  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="label" htmlFor="experienceId">Iskustvo</label>
        <select id="experienceId" name="experienceId" className="input" value={expId} onChange={(e) => setExpId(e.target.value)}>
          {experiences.map((e) => (
            <option key={e.id} value={e.id}>{e.title}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="date">Datum</label>
          <input id="date" name="date" type="date" min={minDate} defaultValue={minDate} required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="groupSize">Osoba</label>
          <input id="groupSize" name="groupSize" type="number" min={1} max={exp.maxGroup} defaultValue={1} className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="note">Poruka lokalcu</label>
        <textarea id="note" name="note" className="input min-h-20" maxLength={500} placeholder="Ćao! Dolazim sa drugaricom, volimo…" />
      </div>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Šaljem…" : "Pošalji zahtev (besplatno)"}</button>
      <p className="text-xs text-muted">Druženje je besplatno. Kontakt podaci se razmenjuju tek kada lokalac prihvati.</p>
    </form>
  );
}
