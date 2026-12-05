import { CITIES } from "@/lib/cities";
import { setDestination } from "@/app/actions/booking";

/** Server-rendered city switcher (works without JavaScript). */
export function CityPicker({ current }: { current: string }) {
  return (
    <form action={setDestination} className="flex items-center gap-2">
      <label htmlFor="city" className="text-sm text-muted">📍 Grad</label>
      <select id="city" name="city" defaultValue={current} className="input w-auto py-1.5">
        {CITIES.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      <button className="btn-ghost py-1.5!">Promeni</button>
    </form>
  );
}
