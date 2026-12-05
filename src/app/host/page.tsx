import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ratingFor } from "@/lib/queries";
import { toggleExperience, simulateVerification } from "../actions/host";
import { CategoryChip, StatusBadge, Stars, formatDate, formatDuration } from "@/components/ui";
import { ExperienceForm } from "./experience-form";

export default async function HostDashboard() {
  const host = await requireUser("LOCAL");
  if (!host.interests) redirect("/quiz");

  const [requests, experiences, rating, earned] = await Promise.all([
    db.tourRequest.findMany({
      where: { localId: host.id, status: { in: ["PENDING", "ACCEPTED", "PAID"] } },
      orderBy: { date: "asc" },
      include: { experience: { select: { title: true } }, tourist: { select: { name: true, avatar: true, country: true } } },
    }),
    db.experience.findMany({ where: { localId: host.id }, orderBy: { createdAt: "desc" } }),
    ratingFor(host.id),
    db.tourRequest.aggregate({
      where: { localId: host.id, status: { in: ["PAID", "COMPLETED"] } },
      _sum: { totalPrice: true, platformFee: true },
      _count: true,
    }),
  ]);
  const earnings = (earned._sum.totalPrice ?? 0) - (earned._sum.platformFee ?? 0);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-muted">Zdravo {host.name} {host.avatar}</p>
        <h1 className="h1">Tvoj panel domaćina</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="card"><div className="text-xs text-muted">Zarada</div><div className="text-2xl font-bold">{earnings} €</div></div>
        <div className="card"><div className="text-xs text-muted">Ture</div><div className="text-2xl font-bold">{earned._count}</div></div>
        <div className="card"><div className="text-xs text-muted">Ocena</div><div className="pt-1"><Stars {...rating} /></div></div>
        <div className="card"><div className="text-xs text-muted">Bodovi</div><div className="text-2xl font-bold text-brand">{host.points}</div></div>
      </div>

      {!host.verified && (
        <div className="card flex flex-wrap items-center gap-3 border-amber-300 bg-amber-50">
          <p className="flex-1 text-sm">
            <b>Verifikuj identitet</b>: verifikovani domaćini se prikazuju sa značkom i dobijaju više zahteva. Ne čuvamo dokumenta,
            samo rezultat provere.
          </p>
          <form action={simulateVerification}><button className="btn-ok">Verifikuj (demo)</button></form>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="h2">Aktivni zahtevi</h2>
        {requests.length === 0 && <p className="card text-sm text-muted">Nema aktivnih zahteva.</p>}
        {requests.map((r) => (
          <Link key={r.id} href={`/requests/${r.id}`} className="card flex items-center gap-4 transition hover:border-brand">
            <span className="text-3xl">{r.tourist.avatar}</span>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{r.tourist.name}{r.tourist.country && <span className="font-normal text-muted"> · {r.tourist.country}</span>}</div>
              <div className="text-sm text-muted">{r.experience.title} · {formatDate(r.date)} · {r.groupSize} os.</div>
            </div>
            <span className="hidden text-sm sm:block">match <b>{r.matchScore}%</b></span>
            <StatusBadge status={r.status} />
          </Link>
        ))}
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="h2">Moje ponude</h2>
          {experiences.map((e) => (
            <div key={e.id} className={`card space-y-1 ${e.active ? "" : "opacity-60"}`}>
              <div className="flex items-center gap-2">
                <CategoryChip category={e.category} />
                <span className="text-xs text-muted">{formatDuration(e.durationMinutes)} · {e.pricePerPerson} €/os.</span>
                <form action={toggleExperience} className="ml-auto">
                  <input type="hidden" name="experienceId" value={e.id} />
                  <button className="text-xs underline cursor-pointer">{e.active ? "Pauziraj" : "Aktiviraj"}</button>
                </form>
              </div>
              <div className="font-semibold">{e.title}</div>
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <h2 className="h2">Nova ponuda</h2>
          <ExperienceForm />
        </div>
      </section>

      <section className="card flex flex-wrap items-center gap-3">
        <p className="flex-1 text-sm">
          💡 Znaš mesto koje turisti nikad ne nađu? Podeli <b>lokalni tip</b> i dobij bodove za popuste kod partnera.
        </p>
        <Link href="/tips" className="btn-ghost">Dodaj tip</Link>
      </section>
    </div>
  );
}
