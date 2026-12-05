import { requireUser } from "@/lib/auth";
import { PREMIUM_PERKS, PREMIUM_PLANS, formatEur, isPremium } from "@/lib/pricing";
import { activatePremium } from "../actions/host";

export default async function PremiumPage() {
  const user = await requireUser();
  const premium = isPremium(user);
  const plan = PREMIUM_PLANS.find((p) => p.id === user.premiumPlan);

  return (
    <div className="space-y-8">
      <div className="space-y-2 text-center">
        <span className="chip">⭐ Premium pass</span>
        <h1 className="h1">Putuj jeftinije uz Lokalac Premium</h1>
        <p className="mx-auto max-w-xl text-muted">
          Osnovna aplikacija je besplatna zauvek. Premium donosi popuste kod naših partnera u svim gradovima.
        </p>
      </div>

      {premium && (
        <div className="card space-y-4 border-2 border-amber-400 bg-amber-50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-lg font-semibold">⭐ Premium je aktivan{plan && ` (${plan.name})`}</div>
            <div className="text-sm text-muted">važi do {user.premiumUntil!.toLocaleDateString("sr-Latn-RS")}</div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {PREMIUM_PERKS.filter((p) => p.code).map((p) => (
              <div key={p.title} className="flex items-center gap-3 rounded-xl bg-white p-3">
                <span className="text-2xl">{p.emoji}</span>
                <div className="flex-1 text-sm">
                  <div className="font-semibold">{p.title}</div>
                  <div className="text-muted">{p.benefit}</div>
                </div>
                <code className="rounded bg-cream px-2 py-1 text-xs font-bold">{p.code}</code>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card space-y-3">
          <h2 className="h2">Besplatno</h2>
          <ul className="space-y-1.5 text-sm">
            <li>✔ matchmaking i druženje sa lokalcima</li>
            <li>✔ pregled i rezervacija proverenih agencija</li>
            <li>✔ lokalni tipovi za sve gradove</li>
            <li className="text-muted">✖ partnerski popusti</li>
            <li className="text-muted">✖ bez reklama</li>
          </ul>
        </div>
        <div className="card space-y-3 border-2 border-amber-400">
          <h2 className="h2">⭐ Premium</h2>
          <ul className="space-y-1.5 text-sm">
            <li>✔ sve iz besplatne verzije</li>
            {PREMIUM_PERKS.map((p) => (
              <li key={p.title}>{p.emoji} <b>{p.title}</b>: {p.benefit}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {PREMIUM_PLANS.map((p) => (
          <form key={p.id} action={activatePremium} className={`card flex flex-col gap-2 text-center ${p.id === "yearly" ? "border-2 border-brand" : ""}`}>
            <input type="hidden" name="plan" value={p.id} />
            {p.id === "yearly" && <span className="chip mx-auto">najisplativije</span>}
            <div className="font-semibold">{p.name}</div>
            <div className="text-3xl font-bold">{formatEur(p.price)}</div>
            <div className="text-xs text-muted">{p.note}</div>
            <button className="btn-primary mt-auto">{premium ? "Produži (demo)" : "Aktiviraj (demo)"}</button>
          </form>
        ))}
      </div>
      <p className="text-center text-xs text-muted">
        Cene su radne pretpostavke i menjaju se na jednom mestu u kodu. Plaćanje je u demu simulirano.
      </p>
    </div>
  );
}
