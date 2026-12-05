import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CHECK_LABELS } from "@/lib/agency";
import { CategoryChip, formatDuration } from "@/components/ui";
import { AgencyBookingForm } from "./booking-form";

function tomorrowIso() {
  return new Date(Date.now() + 86400000).toISOString().slice(0, 10);
}

export default async function AgencyPage({ params }: PageProps<"/agencies/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const agency = await db.agency.findUnique({
    where: { id },
    include: { tours: { orderBy: { price: "asc" } } },
  });
  if (!agency) notFound();

  return (
    <div className="space-y-6">
      <Link href="/agencies" className="text-sm text-muted underline">← sve agencije</Link>

      <div className="card flex flex-col gap-4 md:flex-row md:items-center">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-5xl">{agency.logo}</div>
        <div className="flex-1 space-y-1">
          <h1 className="h1">{agency.name}</h1>
          <p className="text-muted">{agency.description}</p>
          <p className="text-sm">
            <span className="text-amber-500">★</span> <b>{agency.rating.toFixed(1)}</b> · 📍 {agency.city}
          </p>
        </div>
        <div className="rounded-xl bg-green-50 p-3 text-xs text-ok">
          <div className="mb-1 font-semibold">✔ Proverena agencija</div>
          {agency.checks.split(",").map((c) => (
            <div key={c}>✔ {CHECK_LABELS[c] ?? c}</div>
          ))}
          <div className="mt-1 text-muted">Licenca {agency.licenseNo}</div>
          <div className="text-muted">Provereno {agency.verifiedAt.toLocaleDateString("sr-Latn-RS")}</div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-5">
        <section className="space-y-3 md:col-span-3">
          <h2 className="h2">Ture</h2>
          {agency.tours.map((t) => (
            <div key={t.id} className="card space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryChip category={t.category} />
                <span className="text-xs text-muted">⏱ {formatDuration(t.durationMinutes)} · 👥 do {t.maxGroup}</span>
              </div>
              <h3 className="text-lg font-semibold">{t.title}</h3>
              <p className="text-sm text-muted">{t.description}</p>
              <p className="text-sm"><b>{t.price} €</b> po osobi</p>
            </div>
          ))}
        </section>
        {user.role === "TOURIST" && (
          <aside className="md:col-span-2">
            <section className="card space-y-3">
              <h2 className="font-semibold">Rezerviši turu</h2>
              <AgencyBookingForm
                tours={agency.tours.map((t) => ({ id: t.id, title: t.title, price: t.price, maxGroup: t.maxGroup }))}
                minDate={tomorrowIso()}
              />
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}
