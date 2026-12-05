import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { contactVisible, getRequestForUser } from "@/lib/queries";
import { quote } from "@/lib/pricing";
import {
  cancelRequest,
  completeRequest,
  leaveReview,
  payRequest,
  respondToRequest,
  sendMessage,
} from "../../actions/booking";
import { StatusBadge, VerifiedBadge, formatDate, formatDuration } from "@/components/ui";
import { AutoRefresh } from "./auto-refresh";

const STEPS = ["PENDING", "ACCEPTED", "PAID", "COMPLETED"] as const;
const STEP_LABELS = ["Zahtev poslat", "Domaćin prihvatio", "Plaćeno", "Tura održana"];

export default async function RequestPage({ params }: PageProps<"/requests/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const req = await getRequestForUser(user, id);
  // 404 (not 403) for other people's bookings: does not even reveal that the id exists.
  if (!req) notFound();

  const isHost = user.id === req.localId;
  const other = isHost ? req.tourist : req.local;
  const showContact = contactVisible(req.status);
  const stepIndex = STEPS.indexOf(req.status as (typeof STEPS)[number]);
  const closed = req.status === "DECLINED" || req.status === "CANCELLED";
  const q = quote(req.experience.pricePerPerson, req.groupSize);

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={5} />
      <Link href="/requests" className="text-sm text-muted underline">← svi zahtevi</Link>

      <div className="card space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="h2">{req.experience.title}</h1>
            <p className="text-sm text-muted">
              {formatDate(req.date)} · {req.groupSize} os. · {formatDuration(req.experience.durationMinutes)} · 📍 {req.experience.area}
            </p>
          </div>
          <StatusBadge status={req.status} />
        </div>

        {!closed && (
          <ol className="grid grid-cols-4 gap-2 text-center text-xs">
            {STEP_LABELS.map((label, i) => (
              <li key={label} className="space-y-1">
                <div className={`h-1.5 rounded-full ${i <= stepIndex ? "bg-brand" : "bg-line"}`} />
                <span className={i <= stepIndex ? "font-semibold" : "text-muted"}>{label}</span>
              </li>
            ))}
          </ol>
        )}

        {/* ---- Next action, depending on role and status ---- */}
        <div className="rounded-xl bg-cream p-4">
          {isHost && req.status === "PENDING" && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="flex-1 text-sm">
                <b>{req.tourist.name}</b> želi ovu turu. Match pri slanju: <b>{req.matchScore}%</b>. Zarađuješ <b>{q.hostEarns} €</b>{" "}
                (posle provizije od {q.fee} €).
              </p>
              <form action={respondToRequest}>
                <input type="hidden" name="requestId" value={req.id} />
                <button name="decision" value="decline" className="btn-ghost mr-2">Odbij</button>
                <button name="decision" value="accept" className="btn-ok">Prihvati</button>
              </form>
            </div>
          )}
          {!isHost && req.status === "PENDING" && <p className="text-sm">⏳ Čekamo da {req.local.name} odgovori. Dok čekaš, dogovorite detalje u chatu.</p>}

          {!isHost && req.status === "ACCEPTED" && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="flex-1 text-sm">
                🎉 {req.local.name} je prihvatio/la! Plati <b>{req.totalPrice} €</b> da potvrdiš turu. Novac čuvamo dok se tura ne
                održi.
              </p>
              <form action={payRequest}>
                <input type="hidden" name="requestId" value={req.id} />
                <button className="btn-primary">💳 Plati {req.totalPrice} € (demo)</button>
              </form>
            </div>
          )}
          {isHost && req.status === "ACCEPTED" && <p className="text-sm">Prihvatio/la si. Čekamo da gost plati, a onda dobijate kontakt jedno drugog.</p>}

          {req.status === "PAID" && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="flex-1 text-sm">✅ Dogovoreno! Tura je plaćena i potvrđena.</p>
              {isHost && (
                <form action={completeRequest}>
                  <input type="hidden" name="requestId" value={req.id} />
                  <button className="btn-ok">Označi turu kao održanu</button>
                </form>
              )}
            </div>
          )}

          {req.status === "COMPLETED" && !isHost && !req.review && (
            <form action={leaveReview} className="space-y-2">
              <input type="hidden" name="requestId" value={req.id} />
              <p className="text-sm font-semibold">Kako je bilo sa {req.local.name}?</p>
              <div className="flex gap-3">
                {[5, 4, 3, 2, 1].map((n) => (
                  <label key={n} className="flex cursor-pointer items-center gap-1 text-sm">
                    <input type="radio" name="rating" value={n} defaultChecked={n === 5} /> {"★".repeat(n)}
                  </label>
                ))}
              </div>
              <textarea name="comment" className="input" maxLength={500} placeholder="Šta ti se najviše dopalo?" />
              <button className="btn-primary">Ostavi ocenu</button>
            </form>
          )}
          {req.status === "COMPLETED" && req.review && (
            <p className="text-sm">⭐ Ocena: {"★".repeat(req.review.rating)} {req.review.comment && `„${req.review.comment}“`}</p>
          )}
          {req.status === "COMPLETED" && isHost && !req.review && <p className="text-sm">Tura je održana. +50 bodova! Čekamo ocenu gosta.</p>}

          {req.status === "DECLINED" && <p className="text-sm">Domaćin nije dostupan za ovaj termin. {!isHost && <Link href="/explore" className="underline">Pogledaj druge lokalce</Link>}</p>}
          {req.status === "CANCELLED" && <p className="text-sm">Ovaj zahtev je otkazan.</p>}
        </div>

        {["PENDING", "ACCEPTED"].includes(req.status) && (
          <form action={cancelRequest} className="text-right">
            <input type="hidden" name="requestId" value={req.id} />
            <button className="text-xs text-muted underline cursor-pointer">Otkaži zahtev</button>
          </form>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* ---- Chat ---- */}
        <section className="card flex flex-col md:col-span-2">
          <h2 className="mb-3 font-semibold">Poruke</h2>
          <div className="flex max-h-96 min-h-40 flex-col gap-2 overflow-y-auto">
            {req.messages.length === 0 && <p className="text-sm text-muted">Još nema poruka.</p>}
            {req.messages.map((msg) => {
              const mine = msg.senderId === user.id;
              return (
                <div key={msg.id} className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${mine ? "self-end bg-brand text-white" : "self-start bg-cream"}`}>
                  {msg.body}
                  <div className={`mt-0.5 text-[10px] ${mine ? "text-white/70" : "text-muted"}`}>
                    {msg.createdAt.toLocaleTimeString("sr-Latn-RS", { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              );
            })}
          </div>
          {!closed && (
            <form action={sendMessage} className="mt-3 flex gap-2">
              <input type="hidden" name="requestId" value={req.id} />
              <input name="body" className="input" placeholder="Napiši poruku…" maxLength={1000} required autoComplete="off" />
              <button className="btn-primary">Pošalji</button>
            </form>
          )}
          {!showContact && !closed && (
            <p className="mt-2 text-xs text-muted">🔒 Brojevi telefona, emailovi i nalozi na mrežama se sakrivaju dok tura nije plaćena, radi vaše zaštite.</p>
          )}
        </section>

        {/* ---- Other side ---- */}
        <aside className="card space-y-2">
          <div className="flex items-center gap-3">
            <span className="text-4xl">{other.avatar}</span>
            <div>
              <div className="font-semibold">{other.name}</div>
              {isHost ? (req.tourist.country && <div className="text-xs text-muted">iz: {req.tourist.country}</div>) : <VerifiedBadge verified={req.local.verified} />}
            </div>
          </div>
          {!isHost && <Link href={`/hosts/${req.local.id}`} className="text-sm text-brand underline">Profil domaćina</Link>}
          <div className="border-t border-line pt-2 text-sm">
            <div className="font-medium">Kontakt</div>
            {showContact ? (
              <div className="space-y-0.5 text-sm">
                <div>📞 {other.phone ?? "nije unet"}</div>
                <div>✉️ {other.email}</div>
              </div>
            ) : (
              <p className="text-xs text-muted">🔒 Vidljiv posle plaćanja</p>
            )}
          </div>
          <div className="border-t border-line pt-2 text-xs text-muted">
            Ukupno {req.totalPrice} € · {isHost ? `ti dobijaš ${req.totalPrice - req.platformFee} €` : "uključuje zaštitu kupca"}
          </div>
        </aside>
      </div>
    </div>
  );
}
