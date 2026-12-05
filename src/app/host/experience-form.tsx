"use client";

import { useActionState, useEffect, useRef } from "react";
import { createExperience } from "../actions/host";
import { DIMENSIONS, DIMENSION_EMOJI, DIMENSION_LABELS } from "@/lib/matching";

export function ExperienceForm() {
  const [state, action, pending] = useActionState(createExperience, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state && !state.error) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="card space-y-3">
      <input name="title" className="input" placeholder="Naslov, npr. Zemun za ljubitelje ribe" required />
      <textarea name="description" className="input min-h-20" placeholder="Šta gost doživljava?" required />
      <div className="grid grid-cols-2 gap-2">
        <select name="category" className="input" defaultValue="food">
          {DIMENSIONS.map((d) => (
            <option key={d} value={d}>{DIMENSION_EMOJI[d]} {DIMENSION_LABELS[d]}</option>
          ))}
        </select>
        <input name="area" className="input" placeholder="Kvart" required />
        <label className="text-xs text-muted">Trajanje (min)<input name="durationMinutes" type="number" min={30} defaultValue={120} className="input" /></label>
        <label className="text-xs text-muted">Cena €/osobi<input name="pricePerPerson" type="number" min={0} defaultValue={20} className="input" /></label>
        <label className="text-xs text-muted">Max osoba<input name="maxGroup" type="number" min={1} defaultValue={4} className="input" /></label>
      </div>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state && !state.error && <p className="text-sm text-ok">Ponuda je objavljena.</p>}
      <button className="btn-primary w-full" disabled={pending}>Objavi ponudu</button>
    </form>
  );
}
