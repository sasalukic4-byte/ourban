import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatDuration } from "@/components/ui";

export default async function BookingPage({ params }: PageProps<"/bookings/[id]">) {
  const { id } = await params;
  const user = await requireUser("TOURIST");
  const booking = await db.agencyBooking.findUnique({
    where: { id },
    include: { tour: { include: { agency: true } } },
  });
  // Only the owner can see a booking; others get 404.
  if (!booking || booking.touristId !== user.id) notFound();
  const { tour } = booking;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link href="/requests" className="text-sm text-muted underline">← moje ture</Link>
      <div className="card space-y-4 text-center">
        <div className="text-5xl">✅</div>
        <h1 className="h2">Rezervacija potvrđena</h1>
        <p className="text-muted">{tour.agency.logo} {tour.agency.name} je dobila tvoju rezervaciju.</p>
        <div className="rounded-xl bg-cream p-4 text-left text-sm">
          <div className="font-semibold">{tour.title}</div>
          <div className="text-muted">{formatDate(booking.date)} · {booking.groupSize} os. · {formatDuration(tour.durationMinutes)}</div>
          <div className="mt-2 flex justify-between"><span>Plaćeno</span><b>{booking.totalPrice} €</b></div>
          <div className="mt-2 flex justify-between"><span>Kod rezervacije</span><code className="font-bold">{booking.id.slice(-8).toUpperCase()}</code></div>
        </div>
        <p className="text-xs text-muted">Pokaži kod vodiču na početku ture. Otkazivanje prema uslovima agencije.</p>
      </div>
      <Link href="/explore/locals" className="card flex items-center gap-3 transition hover:border-brand">
        <span className="text-3xl">🧑‍🤝‍🧑</span>
        <span className="flex-1 text-sm">Posle ture: upoznaj i lokalca koji ti odgovara, besplatno.</span>
        <span className="text-brand">→</span>
      </Link>
    </div>
  );
}
