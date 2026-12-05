import { CITIES } from "@/lib/cities";
import { setDestination } from "@/app/actions/profile";
import { getT } from "@/i18n/server";

/** Server-rendered city switcher for Explorers (works without JavaScript). */
export async function CityPicker({ current }: { current: string }) {
  const { t } = await getT();
  return (
    <form action={setDestination} className="flex items-center gap-2">
      <label htmlFor="city" className="text-sm text-muted">📍 {t("common.city")}</label>
      <select id="city" name="city" defaultValue={current} className="input w-auto py-1.5">
        {CITIES.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      <button className="btn-ghost py-1.5!">{t("common.changeCity")}</button>
    </form>
  );
}
