import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CategoryChip } from "@/components/ui";
import { CityPicker } from "@/components/city-picker";
import { CHECK_LABELS } from "@/lib/agency";

export default async function AgenciesPage() {
  const user = await requireUser();
  const agencies = await db.agency.findMany({
    where: { city: user.city },
    orderBy: { rating: "desc" },
    include: { tours: { orderBy: { price: "asc" } } },
  });

  return (
    <div className="space-y-6">
      {user.role === "TOURIST" && <Link href="/explore" className="text-sm text-muted underline">← nazad na izbor</Link>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">Proverene agencije: {user.city}</h1>
          <p className="text-muted">Svaku agenciju smo proverili pre nego što je ušla na platformu.</p>
        </div>
        {user.role === "TOURIST" && <CityPicker current={user.city} />}
      </div>

      <div className="card flex flex-wrap gap-x-6 gap-y-1 bg-green-50 text-sm">
        <b className="w-full text-ok">✔ Šta znači „proverena“?</b>
        <span>📄 važeća licenca turističke agencije</span>
        <span>🛡️ polisa osiguranja putnika</span>
        <span>⭐ min. ocena 4.3 na javnim recenzijama</span>
        <span>🤝 potpisan ugovor sa nama</span>
      </div>

      {agencies.length === 0 && <p className="card text-muted">Još nemamo partnersku agenciju u gradu {user.city}.</p>}

      <div className="space-y-4">
        {agencies.map((a) => (
          <Link key={a.id} href={`/agencies/${a.id}`} className="card flex flex-col gap-3 transition hover:border-ok hover:shadow-md">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-3xl">{a.logo}</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-semibold">{a.name}</span>
                  <span className="text-sm"><span className="text-amber-500">★</span> <b>{a.rating.toFixed(1)}</b></span>
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-ok">
                  {a.checks.split(",").map((c) => (
                    <span key={c}>✔ {CHECK_LABELS[c] ?? c}</span>
                  ))}
                </div>
                <p className="mt-1 text-sm text-muted">{a.description}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
              {[...new Set(a.tours.map((t) => t.category))].map((c) => (
                <CategoryChip key={c} category={c} />
              ))}
              <span className="ml-auto text-sm">{a.tours.length} {a.tours.length === 1 ? "tura" : a.tours.length < 5 ? "ture" : "tura"} · od <b>{a.tours[0]?.price} €</b>/osobi</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
