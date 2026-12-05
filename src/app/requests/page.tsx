import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { StatusBadge, formatDate } from "@/components/ui";

export default async function RequestsPage() {
  const user = await requireUser();
  const isHost = user.role === "LOCAL";
  const [requests, bookings] = await Promise.all([
    db.tourRequest.findMany({
      where: isHost ? { localId: user.id } : { touristId: user.id },
      orderBy: { updatedAt: "desc" },
      include: {
        experience: { select: { title: true } },
        tourist: { select: { name: true, avatar: true } },
        local: { select: { name: true, avatar: true } },
      },
    }),
    isHost
      ? Promise.resolve([])
      : db.agencyBooking.findMany({
          where: { touristId: user.id },
          orderBy: { createdAt: "desc" },
          include: { tour: { include: { agency: { select: { name: true, logo: true } } } } },
        }),
  ]);

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="h1">{isHost ? "Zahtevi gostiju" : "Moje ture"}</h1>
        {!isHost && <h2 className="h2 pt-2">🧑‍🤝‍🧑 Sa lokalcima</h2>}
        {requests.length === 0 && (
          <div className="card text-muted">
            Još nema zahteva.{" "}
            {!isHost && <Link href="/explore/locals" className="text-brand underline">Pronađi lokalca →</Link>}
          </div>
        )}
        {requests.map((r) => {
          const other = isHost ? r.tourist : r.local;
          return (
            <Link key={r.id} href={`/requests/${r.id}`} className="card flex items-center gap-4 transition hover:border-brand">
              <span className="text-3xl">{other.avatar}</span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{r.experience.title}</div>
                <div className="text-sm text-muted">sa {other.name} · {formatDate(r.date)} · {r.groupSize} os.</div>
              </div>
              {isHost && r.pointsAwarded > 0 && <span className="text-sm font-semibold text-brand">+{r.pointsAwarded}</span>}
              <StatusBadge status={r.status} />
            </Link>
          );
        })}
      </section>

      {!isHost && (
        <section className="space-y-3">
          <h2 className="h2">🏢 Sa agencijama</h2>
          {bookings.length === 0 && (
            <div className="card text-muted">
              Nema rezervacija. <Link href="/agencies" className="text-brand underline">Proverene agencije →</Link>
            </div>
          )}
          {bookings.map((b) => (
            <Link key={b.id} href={`/bookings/${b.id}`} className="card flex items-center gap-4 transition hover:border-ok">
              <span className="text-3xl">{b.tour.agency.logo}</span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{b.tour.title}</div>
                <div className="text-sm text-muted">{b.tour.agency.name} · {formatDate(b.date)} · {b.groupSize} os. · {b.totalPrice} €</div>
              </div>
              <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">Plaćeno</span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
