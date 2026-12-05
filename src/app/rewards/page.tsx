import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { POINTS } from "@/lib/pricing";
import { RedeemButton } from "./redeem-button";

export default async function RewardsPage() {
  const user = await requireUser("LOCAL");
  const [vouchers, mine, history] = await Promise.all([
    db.voucher.findMany({
      where: { active: true },
      orderBy: { pointsCost: "asc" },
      include: { agency: { select: { name: true, logo: true, city: true } } },
    }),
    db.redemption.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { voucher: { include: { agency: { select: { name: true, logo: true } } } } },
    }),
    db.tourRequest.findMany({
      where: { localId: user.id, pointsAwarded: { gt: 0 } },
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: { tourist: { select: { name: true } }, experience: { select: { title: true } } },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div className="card flex flex-wrap items-center gap-6 bg-gradient-to-br from-brand-soft to-white">
        <div>
          <div className="text-sm text-muted">Tvoji bodovi</div>
          <div className="text-5xl font-bold text-brand">{user.points}</div>
        </div>
        <div className="flex-1 text-sm text-muted">
          Lokalci ne naplaćuju druženje. Umesto toga skupljaju bodove i menjaju ih za <b>vaučere za putovanja</b> kod naših
          partnerskih agencija.
        </div>
        <ul className="space-y-0.5 text-sm">
          <li>🤝 potvrđena tura: <b>+{POINTS.confirmedTour}</b> (+{POINTS.fiveStarBonus} za 5★)</li>
          <li>📝 anketa o gradu: <b>+{POINTS.survey}</b></li>
          <li>💡 lokalni tip: <b>+{POINTS.localTip}</b></li>
        </ul>
      </div>

      <section className="space-y-3">
        <h2 className="h2">Vaučeri partnerskih agencija</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {vouchers.map((v) => {
            const enough = user.points >= v.pointsCost;
            return (
              <div key={v.id} className="card flex flex-col gap-2">
                <div className="flex items-center gap-2 text-sm text-muted">
                  <span className="text-2xl">{v.agency.logo}</span> {v.agency.name} · {v.agency.city}
                </div>
                <div className="text-lg font-semibold">{v.title}</div>
                <div className="text-sm">vrednost <b>{v.value} €</b></div>
                <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
                  <span className={`font-bold ${enough ? "text-brand" : "text-muted"}`}>{v.pointsCost} bodova</span>
                  <RedeemButton voucherId={v.id} disabled={!enough} missing={v.pointsCost - user.points} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {mine.length > 0 && (
        <section className="space-y-3">
          <h2 className="h2">Moji vaučeri</h2>
          {mine.map((r) => (
            <div key={r.id} className="card flex flex-wrap items-center gap-3">
              <span className="text-2xl">{r.voucher.agency.logo}</span>
              <div className="flex-1">
                <div className="font-semibold">{r.voucher.title}</div>
                <div className="text-xs text-muted">{r.voucher.agency.name} · {r.createdAt.toLocaleDateString("sr-Latn-RS")}</div>
              </div>
              <code className="rounded-lg bg-cream px-3 py-1.5 font-bold tracking-wider">{r.code}</code>
            </div>
          ))}
        </section>
      )}

      {history.length > 0 && (
        <section className="space-y-2">
          <h2 className="h2">Poslednje zarađeno</h2>
          {history.map((h) => (
            <div key={h.id} className="flex justify-between border-b border-line py-2 text-sm">
              <span>{h.experience.title} · sa {h.tourist.name}</span>
              <b className="text-brand">+{h.pointsAwarded}</b>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
