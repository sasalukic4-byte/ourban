import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { matchUsers, ratingFor } from "@/lib/queries";
import { DIMENSIONS, DIMENSION_EMOJI, DIMENSION_LABELS, parseInterests } from "@/lib/matching";
import { CategoryChip, Languages, MatchBadge, Stars, VerifiedBadge, formatDuration } from "@/components/ui";
import { RequestForm } from "./request-form";

function tomorrowIso() {
  return new Date(Date.now() + 86400000).toISOString().slice(0, 10);
}

export default async function HostPage({ params }: PageProps<"/hosts/[id]">) {
  const { id } = await params;
  const viewer = await requireUser();
  // Public profile fields only: email and phone are never selected here.
  const host = await db.user.findFirst({
    where: { id, role: "LOCAL" },
    select: {
      id: true, name: true, avatar: true, bio: true, languages: true, interests: true, verified: true, createdAt: true,
      experiences: { where: { active: true }, orderBy: { pricePerPerson: "asc" } },
      reviewsReceived: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, rating: true, comment: true, createdAt: true, author: { select: { name: true, avatar: true, country: true } } },
      },
    },
  });
  if (!host) notFound();

  const rating = await ratingFor(host.id);
  const m = viewer.role === "TOURIST" ? matchUsers(viewer, host) : null;
  const hv = parseInterests(host.interests);
  const tv = parseInterests(viewer.interests);
  const maxH = hv ? Math.max(...DIMENSIONS.map((d) => hv[d]), 1) : 1;
  const maxT = tv ? Math.max(...DIMENSIONS.map((d) => tv[d]), 1) : 1;

  return (
    <div className="space-y-6">
      <Link href="/explore" className="text-sm text-muted underline">← svi lokalci</Link>

      <div className="card flex flex-col gap-5 md:flex-row md:items-center">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-brand-soft text-6xl">{host.avatar}</div>
        <div className="flex-1 space-y-1">
          <h1 className="h1">{host.name}</h1>
          <div className="flex flex-wrap items-center gap-3">
            <Stars {...rating} />
            <VerifiedBadge verified={host.verified} />
            <Languages value={host.languages} />
          </div>
          <p className="pt-2 text-muted">{host.bio}</p>
        </div>
        {m && <MatchBadge score={m.score} size="lg" />}
      </div>

      <div className="grid gap-6 md:grid-cols-5">
        <div className="space-y-6 md:col-span-3">
          <section className="space-y-3">
            <h2 className="h2">Ponude</h2>
            {host.experiences.map((e) => (
              <div key={e.id} className="card space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryChip category={e.category} />
                  <span className="text-xs text-muted">⏱ {formatDuration(e.durationMinutes)} · 👥 do {e.maxGroup} · 📍 {e.area}</span>
                </div>
                <h3 className="text-lg font-semibold">{e.title}</h3>
                <p className="text-sm text-muted">{e.description}</p>
                <p className="text-sm"><b>{e.pricePerPerson} €</b> po osobi</p>
              </div>
            ))}
          </section>

          <section className="space-y-3">
            <h2 className="h2">Ocene gostiju</h2>
            <p className="text-xs text-muted">Ocenu može da ostavi samo gost čija je tura plaćena i završena preko platforme.</p>
            {host.reviewsReceived.length === 0 && <p className="text-sm text-muted">Još nema ocena.</p>}
            {host.reviewsReceived.map((r) => (
              <div key={r.id} className="card">
                <div className="flex items-center gap-2 text-sm">
                  <span>{r.author.avatar}</span>
                  <b>{r.author.name}</b>
                  {r.author.country && <span className="text-muted">· {r.author.country}</span>}
                  <span className="ml-auto text-amber-500">{"★".repeat(r.rating)}<span className="text-line">{"★".repeat(5 - r.rating)}</span></span>
                </div>
                {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
              </div>
            ))}
          </section>
        </div>

        <aside className="space-y-6 md:col-span-2">
          {m && hv && tv && (
            <section className="card space-y-3">
              <h2 className="font-semibold">Zašto se slažete</h2>
              <p className="text-sm">{m.reason}</p>
              <div className="space-y-2">
                {DIMENSIONS.map((d) => (
                  <div key={d} className="text-xs">
                    <div className="mb-0.5 flex justify-between">
                      <span>{DIMENSION_EMOJI[d]} {DIMENSION_LABELS[d]}</span>
                    </div>
                    <div className="flex gap-1">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                        <div className="h-full bg-brand" style={{ width: `${(tv[d] / maxT) * 100}%` }} />
                      </div>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                        <div className="h-full bg-ink" style={{ width: `${(hv[d] / maxH) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted"><span className="text-brand">■</span> ti · <span>■</span> {host.name}</p>
            </section>
          )}

          {viewer.role === "TOURIST" && host.experiences.length > 0 && (
            <section className="card space-y-3">
              <h2 className="font-semibold">Pošalji zahtev</h2>
              <RequestForm
                experiences={host.experiences.map((e) => ({ id: e.id, title: e.title, price: e.pricePerPerson, maxGroup: e.maxGroup }))}
                minDate={tomorrowIso()}
              />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
