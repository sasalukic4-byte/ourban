import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { avgReview } from "@/lib/rules";
import { getT } from "@/i18n/server";

const DAY = 86400_000;
function nowMs() {
  return Date.now();
}

function pct(a: number, b: number) {
  return b > 0 ? Math.round((1000 * a) / b) / 10 : null;
}

/**
 * Success metrics (concept doc, "Merila uspeha"). Main metric: share of Go Local matches
 * that ended in a held meetup rated 4+ by BOTH sides. Supporting metrics explain why it moves.
 */
export default async function MetricsPage() {
  await requireUser("ADMIN");
  const { t } = await getT();
  const now = nowMs();
  const dayAgo = new Date(now - DAY);
  const monthAgo = new Date(now - 30 * DAY);

  const [matches, completed, explorers, explorersWithPass, insiders, heldRecent, responded, views, bookings, held, incidents, reports, flagged, passesSold, perksUsed] =
    await Promise.all([
      // A match = every request, except PENDING ones still younger than 24h (not decided yet)
      db.meetup.count({ where: { NOT: { status: "PENDING", createdAt: { gte: dayAgo } } } }),
      db.meetup.findMany({ where: { status: "COMPLETED" }, select: { reviews: { select: { punctuality: true, communication: true, safety: true, profileMatch: true } } } }),
      db.user.count({ where: { role: "EXPLORER", profile: { not: null } } }),
      db.user.count({ where: { role: "EXPLORER", profile: { not: null }, passUntil: { gt: new Date(now) } } }),
      db.user.count({ where: { role: "INSIDER", verificationLevel: { gte: 2 } } }),
      db.meetup.groupBy({ by: ["insiderId"], where: { status: "COMPLETED", startsAt: { gte: monthAgo } }, _count: true }),
      db.meetup.findMany({ where: { respondedAt: { not: null } }, select: { createdAt: true, respondedAt: true } }),
      db.tour.aggregate({ _sum: { views: true } }),
      db.booking.count({ where: { status: { not: "REJECTED" } } }),
      db.meetup.count({ where: { status: "COMPLETED" } }),
      db.safetyIncident.count(),
      db.report.count(),
      db.review.count({ where: { flagged: true } }),
      db.user.count({ where: { role: "EXPLORER", passPlan: { not: null } } }),
      db.booking.count({ where: { discount: { gt: 0 }, status: { not: "REJECTED" } } }),
    ]);

  const success = completed.filter((m) => m.reviews.length >= 2 && m.reviews.every((r) => avgReview(r) >= 4)).length;
  const main = pct(success, matches);
  const insiders2 = heldRecent.filter((g) => g._count >= 2).length;
  const avgResponse = responded.length
    ? Math.round(responded.reduce((s, m) => s + (m.respondedAt!.getTime() - m.createdAt.getTime()) / 60_000, 0) / responded.length)
    : null;
  const totalViews = views._sum.views ?? 0;
  const incidentCount = incidents + reports + flagged;

  const helpers = [
    { label: t("admin.metrics.passShare"), value: pct(explorersWithPass, explorers), unit: "%", detail: t("admin.metrics.detail", { a: explorersWithPass, b: explorers }), target: "8%" },
    { label: t("admin.metrics.insiders2"), value: pct(insiders2, insiders), unit: "%", detail: t("admin.metrics.detail", { a: insiders2, b: insiders }), target: "40%" },
    {
      label: t("admin.metrics.response"),
      value: avgResponse,
      unit: " min",
      detail: avgResponse !== null ? `${(avgResponse / 60).toFixed(1)} h` : "",
      target: "< 3 h",
    },
    { label: t("admin.metrics.bookingRate"), value: pct(bookings, totalViews), unit: "%", detail: t("admin.metrics.detail", { a: bookings, b: totalViews }), target: "3%" },
    {
      label: t("admin.metrics.incidents"),
      value: held > 0 ? Math.round((1000 * incidentCount) / held) : null,
      unit: "",
      detail: t("admin.metrics.detail", { a: incidentCount, b: held }),
      target: "< 5",
    },
    {
      label: t("common.metricsExtra.perks"),
      value: passesSold > 0 ? Math.round((10 * perksUsed) / passesSold) / 10 : null,
      unit: "",
      detail: t("common.metricsExtra.perksDetail", { a: perksUsed, b: passesSold }),
      target: "3",
    },
  ];

  return (
    <div className="space-y-8">
      <Link href="/admin" className="text-sm text-muted underline">{t("admin.queuesLink")}</Link>
      <h1 className="h1">📈 {t("admin.metrics.title")}</h1>

      <div className="card space-y-3 border-brand bg-brand-soft">
        <div className="text-xs font-semibold uppercase tracking-wide text-brand-dark">{t("admin.metrics.main")}</div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="text-6xl font-bold text-brand">{main !== null ? `${main}%` : "—"}</div>
          <div className="pb-2">
            <div className="font-semibold">{t("admin.metrics.mainLabel")}</div>
            <div className="text-sm text-muted">{t("admin.metrics.formula", { ok: success, total: matches })}</div>
          </div>
        </div>
        <p className="text-xs text-muted">{t("admin.metrics.formulaHint")}</p>
        <p className="text-sm">{t("admin.metrics.why")}</p>
      </div>

      <section className="space-y-3">
        <h2 className="h2">{t("admin.metrics.helpers")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {helpers.map((h) => (
            <div key={h.label} className="card space-y-1">
              <div className="text-sm text-muted">{h.label}</div>
              <div className="text-3xl font-bold">{h.value !== null ? `${h.value}${h.unit}` : t("admin.metrics.noData")}</div>
              <div className="text-xs text-muted">{h.detail}</div>
              <div className="text-xs font-medium text-ok">{t("admin.metrics.target", { v: h.target })}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
