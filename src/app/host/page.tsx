import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ratingFor } from "@/lib/queries";
import { POINTS } from "@/lib/pricing";
import { SURVEYS } from "@/lib/surveys";
import { toggleExperience, simulateVerification } from "../actions/host";
import { CategoryChip, StatusBadge, Stars, formatDate, formatDuration } from "@/components/ui";
import { ExperienceForm } from "./experience-form";

export default async function HostDashboard() {
  const host = await requireUser("LOCAL");
  if (!host.interests) redirect("/quiz");

  const [requests, experiences, rating, confirmed, surveysDone, cheapestVoucher] = await Promise.all([
    db.tourRequest.findMany({
      where: { localId: host.id, status: { in: ["PENDING", "ACCEPTED"] } },
      orderBy: { date: "asc" },
      include: { experience: { select: { title: true } }, tourist: { select: { name: true, avatar: true, country: true } } },
    }),
    db.experience.findMany({ where: { localId: host.id }, orderBy: { createdAt: "desc" } }),
    ratingFor(host.id),
    db.tourRequest.count({ where: { localId: host.id, status: "COMPLETED" } }),
    db.surveyResponse.count({ where: { userId: host.id, city: host.city } }),
    db.voucher.findFirst({ where: { active: true }, orderBy: { pointsCost: "asc" } }),
  ]);
  const surveysLeft = SURVEYS.length - surveysDone;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-muted">Zdravo {host.name} {host.avatar} · 📍 {host.city}</p>
        <h1 className="h1">Tvoj panel lokalca</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Link href="/rewards" className="card border-brand/40 bg-brand-soft transition hover:border-brand">
          <div className="text-xs text-muted">Bodovi</div>
          <div className="text-2xl font-bold text-brand">{host.points}</div>
          <div className="text-xs text-brand underline">zameni za vaučer →</div>
        </Link>
        <div className="card"><div className="text-xs text-muted">Potvrđene ture</div><div className="text-2xl font-bold">{confirmed}</div></div>
        <div className="card"><div className="text-xs text-muted">Ocena</div><div className="pt-1"><Stars {...rating} /></div></div>
        <Link href="/surveys" className="card transition hover:border-brand">
          <div className="text-xs text-muted">Ankete o gradu</div>
          <div className="text-2xl font-bold">{surveysLeft > 0 ? `${surveysLeft} nova` : "✔"}</div>
          {surveysLeft > 0 && <div className="text-xs text-brand underline">+{POINTS.survey} bodova po anketi →</div>}
        </Link>
      </div>

      {cheapestVoucher && host.points < cheapestVoucher.pointsCost && (
        <div className="card text-sm">
          🎯 Još <b>{cheapestVoucher.pointsCost - host.points} bodova</b> do prvog vaučera za putovanje ({cheapestVoucher.title}).
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-brand" style={{ width: `${Math.min(100, (host.points / cheapestVoucher.pointsCost) * 100)}%` }} />
          </div>
        </div>
      )}

      {!host.verified && (
        <div className="card flex flex-wrap items-center gap-3 border-amber-300 bg-amber-50">
          <p className="flex-1 text-sm">
            <b>Verifikuj identitet</b>: verifikovani lokalci dobijaju značku i više zahteva. Ne čuvamo dokumenta, samo rezultat
            provere.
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
          <h2 className="h2">Moja iskustva</h2>
          {experiences.map((e) => (
            <div key={e.id} className={`card space-y-1 ${e.active ? "" : "opacity-60"}`}>
              <div className="flex items-center gap-2">
                <CategoryChip category={e.category} />
                <span className="text-xs text-muted">{formatDuration(e.durationMinutes)} · do {e.maxGroup} os.</span>
                <form action={toggleExperience} className="ml-auto">
                  <input type="hidden" name="experienceId" value={e.id} />
                  <button className="cursor-pointer text-xs underline">{e.active ? "Pauziraj" : "Aktiviraj"}</button>
                </form>
              </div>
              <div className="font-semibold">{e.title}</div>
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <h2 className="h2">Novo iskustvo</h2>
          <ExperienceForm />
        </div>
      </section>

      <section className="card flex flex-wrap items-center gap-3">
        <p className="flex-1 text-sm">
          💡 Znaš mesto koje turisti nikad ne nađu? Podeli <b>lokalni tip</b> za +{POINTS.localTip} bodova.
        </p>
        <Link href="/tips" className="btn-ghost">Dodaj tip</Link>
      </section>
    </div>
  );
}
