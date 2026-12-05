import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isPremium } from "@/lib/pricing";
import { CityPicker } from "@/components/city-picker";

/** Tourist hub: pick the destination and how you want to experience it. */
export default async function ExploreHub() {
  const user = await requireUser("TOURIST");
  if (!user.interests) redirect("/quiz");

  const [locals, agencies, tips] = await Promise.all([
    db.user.count({ where: { role: "LOCAL", city: user.city, experiences: { some: { active: true } } } }),
    db.agency.count({ where: { city: user.city } }),
    db.tip.count({ where: { city: user.city } }),
  ]);
  const premium = isPremium(user);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Zdravo {user.name} {user.avatar}</p>
          <h1 className="h1">Kako želiš da upoznaš {user.city}?</h1>
        </div>
        <CityPicker current={user.city} />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Link href="/explore/locals" className="card group flex flex-col gap-3 border-2 transition hover:border-brand hover:shadow-lg">
          <div className="text-5xl">🧑‍🤝‍🧑</div>
          <h2 className="h2">Sa lokalcima</h2>
          <p className="text-sm text-muted">
            Upoznaj ljude koji tu žive i koji vole isto što i ti. Druženje je <b>besplatno</b>: lokalci za to dobijaju bodove,
            a ne novac, pa ih vodi želja da pokažu svoj grad.
          </p>
          <ul className="space-y-1 text-sm">
            <li>🤝 match u procentima, uz objašnjenje</li>
            <li>🛡️ verifikovan identitet i ocene pravih gostiju</li>
            <li>💬 dogovor u chatu, kontakt tek posle prihvatanja</li>
          </ul>
          <span className="mt-auto pt-2 font-semibold text-brand group-hover:underline">{locals} lokalaca u gradu {user.city} →</span>
        </Link>

        <Link href="/agencies" className="card group flex flex-col gap-3 border-2 transition hover:border-ok hover:shadow-lg">
          <div className="text-5xl">🏢</div>
          <h2 className="h2">Proverene agencije</h2>
          <p className="text-sm text-muted">
            Klasične ture sa licenciranim vodičima, samo od agencija koje smo <b>lično proverili</b> (licenca, osiguranje,
            recenzije). Sve ponude na jednom mestu, plaćanje preko platforme.
          </p>
          <ul className="space-y-1 text-sm">
            <li>✔ proverena licenca i osiguranje</li>
            <li>💳 sigurno plaćanje, jedna cena</li>
            <li>🧭 izleti i ture za koje treba organizacija</li>
          </ul>
          <span className="mt-auto pt-2 font-semibold text-ok group-hover:underline">{agencies} agencija u gradu {user.city} →</span>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/tips" className="card flex items-center gap-3 transition hover:border-brand">
          <span className="text-3xl">💡</span>
          <div className="flex-1">
            <div className="font-semibold">Lokalni tipovi za {user.city}</div>
            <div className="text-sm text-muted">{tips} skrivenih mesta koje preporučuju lokalci</div>
          </div>
        </Link>
        <Link href="/premium" className="card flex items-center gap-3 border-amber-300 bg-amber-50 transition hover:border-amber-500">
          <span className="text-3xl">⭐</span>
          <div className="flex-1">
            <div className="font-semibold">{premium ? "Premium pass je aktivan" : "Premium pass"}</div>
            <div className="text-sm text-muted">Popusti na taxi, rent-a-car, smeštaj i ostavu za prtljag</div>
          </div>
        </Link>
      </div>
    </div>
  );
}
