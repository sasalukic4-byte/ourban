import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { POINTS } from "@/lib/pricing";
import { CategoryChip } from "@/components/ui";
import { TipForm } from "./tip-form";
import { CityPicker } from "@/components/city-picker";

export default async function TipsPage() {
  const user = await requireUser();
  const tips = await db.tip.findMany({
    where: { city: user.city },
    orderBy: { createdAt: "desc" },
    include: { author: { select: { id: true, name: true, avatar: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">Lokalni tipovi: {user.city}</h1>
        <p className="text-muted">Skrivena mesta koja znaju samo ljudi koji tu žive. Besplatno za sve korisnike.</p>
        {user.role === "TOURIST" && <div className="pt-2"><CityPicker current={user.city} /></div>}
        {tips.length === 0 && <p className="card mt-4 text-muted">Još nema tipova za ovaj grad.</p>}
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-3 md:col-span-2">
          {tips.map((t) => (
            <div key={t.id} className="card space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryChip category={t.category} />
                <span className="text-xs text-muted">📍 {t.area}</span>
              </div>
              <h2 className="font-semibold">{t.title}</h2>
              <p className="text-sm text-muted">{t.description}</p>
              <Link href={`/hosts/${t.author.id}`} className="text-xs text-muted hover:underline">
                {t.author.avatar} preporučuje {t.author.name}
              </Link>
            </div>
          ))}
        </div>
        {user.role === "LOCAL" && (
          <aside className="space-y-2">
            <h2 className="h2">Podeli tip</h2>
            <p className="text-xs text-muted">+{POINTS.localTip} bodova za svaki tip.</p>
            <TipForm />
          </aside>
        )}
      </div>
    </div>
  );
}
