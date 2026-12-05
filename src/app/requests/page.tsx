import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { StatusBadge, formatDate } from "@/components/ui";

export default async function RequestsPage() {
  const user = await requireUser();
  const isHost = user.role === "LOCAL";
  const requests = await db.tourRequest.findMany({
    where: isHost ? { localId: user.id } : { touristId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      experience: { select: { title: true } },
      tourist: { select: { name: true, avatar: true } },
      local: { select: { name: true, avatar: true } },
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="h1">{isHost ? "Zahtevi gostiju" : "Moje ture"}</h1>
      {requests.length === 0 && (
        <div className="card text-muted">
          Još nema zahteva.{" "}
          {!isHost && <Link href="/explore" className="text-brand underline">Pronađi lokalca →</Link>}
        </div>
      )}
      <div className="space-y-3">
        {requests.map((r) => {
          const other = isHost ? r.tourist : r.local;
          return (
            <Link key={r.id} href={`/requests/${r.id}`} className="card flex items-center gap-4 transition hover:border-brand">
              <span className="text-3xl">{other.avatar}</span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{r.experience.title}</div>
                <div className="text-sm text-muted">
                  sa {other.name} · {formatDate(r.date)} · {r.groupSize} os. · {r.totalPrice} €
                </div>
              </div>
              <StatusBadge status={r.status} />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
