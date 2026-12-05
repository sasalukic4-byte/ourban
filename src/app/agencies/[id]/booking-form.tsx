"use client";

import { useActionState, useState } from "react";
import { bookAgencyTour } from "../../actions/booking";

type Tour = { id: string; title: string; price: number; maxGroup: number };

export function AgencyBookingForm({ tours, minDate }: { tours: Tour[]; minDate: string }) {
  const [state, action, pending] = useActionState(bookAgencyTour, undefined);
  const [tourId, setTourId] = useState(tours[0]?.id ?? "");
  const [group, setGroup] = useState(1);
  const tour = tours.find((t) => t.id === tourId);
  if (!tour) return <p className="text-sm text-muted">Agencija trenutno nema ture.</p>;

  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="label" htmlFor="tourId">Tura</label>
        <select id="tourId" name="tourId" className="input" value={tourId} onChange={(e) => setTourId(e.target.value)}>
          {tours.map((t) => (
            <option key={t.id} value={t.id}>{t.title}</option>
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
          <input
            id="groupSize" name="groupSize" type="number" min={1} max={tour.maxGroup} value={group}
            onChange={(e) => setGroup(Number(e.target.value))} className="input"
          />
        </div>
      </div>
      <div className="flex justify-between rounded-xl bg-cream px-3 py-2 text-sm">
        <span>Ukupno</span>
        <b>{tour.price * (group || 1)} €</b>
      </div>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-ok w-full" disabled={pending}>{pending ? "Plaćanje…" : `💳 Plati i rezerviši (demo)`}</button>
      <p className="text-xs text-muted">Plaćanje ide preko platforme. Agencija dobija potvrdu odmah, a ti vaučer sa kodom rezervacije.</p>
    </form>
  );
}
