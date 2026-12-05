import Link from "next/link";
import { db } from "@/lib/db";
import { CITIES, isCity } from "@/lib/cities";
import { DIMENSIONS, parseProfile } from "@/lib/matching";
import { MIN_GROUP_SIZE, aggregateQuestionnaire, safeAverage, safeCounts } from "@/lib/insights";
import { QUESTIONNAIRES } from "@/lib/questionnaires";
import { getT } from "@/i18n/server";
import type { TKey } from "@/i18n/dictionaries";
import { Notice } from "@/components/ui";

function daysAgo(n: number) {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
}

function parseAnswers(json: string): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(json);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/**
 * Public anonymous report for partner agencies (no login). Only users with dataConsent are
 * counted, any group under MIN_GROUP_SIZE is hidden (src/lib/insights.ts), no free text.
 */
export default async function PartnersPage({ searchParams }: PageProps<"/partners">) {
  const { t, lang } = await getT();
  const sp = await searchParams;
  const city = isCity(sp.city) ? sp.city : CITIES[0];
  const since = daysAgo(30);

  const [explorers, tours, bookings, spots, spotsTotal, responses] = await Promise.all([
    db.user.findMany({
      where: { role: "EXPLORER", city, dataConsent: true },
      select: { profile: true, country: true, tripStart: true },
    }),
    db.tour.findMany({ where: { city }, select: { category: true, views: true, opens: true } }),
    db.booking.findMany({
      where: { tour: { city }, status: { not: "REJECTED" }, explorer: { dataConsent: true } },
      select: { tour: { select: { category: true } } },
    }),
    db.hiddenSpot.findMany({
      where: { city, status: "APPROVED", createdAt: { gte: since }, author: { dataConsent: true } },
      select: { category: true },
    }),
    db.hiddenSpot.count({ where: { city, status: "APPROVED" } }),
    db.questionnaireResponse.findMany({
      where: { city, status: "APPROVED", user: { dataConsent: true } },
      select: { questionnaireId: true, answers: true },
    }),
  ]);

  const enough = explorers.length >= MIN_GROUP_SIZE;
  const profiles = explorers.map((e) => parseProfile(e.profile)).filter((p) => p !== null);
  const interests = DIMENSIONS.map((d) => ({ d, avg: safeAverage(profiles.map((p) => p.interests[d])) }));
  const countries = safeCounts(explorers.map((e) => e.country?.trim()).filter((c): c is string => !!c));
  const months = safeCounts(explorers.filter((e) => e.tripStart).map((e) => String(e.tripStart!.getMonth())));

  const guided = DIMENSIONS.map((d) => {
    const ts = tours.filter((x) => x.category === d);
    const views = ts.reduce((s, x) => s + x.views, 0);
    const opens = ts.reduce((s, x) => s + x.opens, 0);
    const booked = bookings.filter((b) => b.tour.category === d).length;
    return { d, views, opens, booked, tours: ts.length };
  }).filter((r) => r.tours > 0);

  const spotsByCat = DIMENSIONS.map((d) => ({ d, n: spots.filter((s) => s.category === d).length })).filter((r) => r.n > 0);

  const questionnaires = QUESTIONNAIRES.map((q) => {
    const rows = responses.filter((r) => r.questionnaireId === q.id).map((r) => parseAnswers(r.answers));
    return { q, n: rows.length, stats: aggregateQuestionnaire(q, rows, lang) };
  }).filter((x) => x.n > 0);

  const hidden = <p className="text-sm text-muted">{t("partners.hidden", { n: MIN_GROUP_SIZE })}</p>;
  const catLabel = (d: string) => t(`common.cat.${d}` as TKey);

  return (
    <div className="space-y-12">
      <header className="appear space-y-3">
        <h1 className="h1">{t("partners.title")}</h1>
        <p className="text-muted">{t("partners.subtitle")}</p>
        <Notice tone="warn">{t("partners.launchNote")}</Notice>
      </header>

      <section className="appear max-w-3xl">
      <Notice tone="info">
        <div className="space-y-2">
          <h2 className="h2">{t("partners.rulesTitle")}</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>{t("partners.rules.r1")}</li>
            <li>{t("partners.rules.r2", { n: MIN_GROUP_SIZE })}</li>
            <li>{t("partners.rules.r3")}</li>
            <li>{t("partners.rules.r4")}</li>
          </ul>
        </div>
      </Notice>
      </section>

      <section className="appear space-y-3 border-t border-line pt-8">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="label mb-0 mr-1">{t("partners.cityLabel")}:</span>
        {CITIES.map((c) => (
          <Link
            key={c}
            href={`/partners?city=${encodeURIComponent(c)}`}
            className={`inline-flex min-h-11 items-center rounded-pill border px-4 text-sm ${c === city ? "border-brand bg-brand-tint font-semibold text-on-brand-tint" : "border-line bg-raised text-ink"}`}
          >
            {c}
          </Link>
        ))}
      </div>

      <p className="text-sm text-muted">{enough ? t("partners.sample", { n: explorers.length }) : t("partners.hidden", { n: MIN_GROUP_SIZE })}</p>

      </section>

      <div className="appear grid gap-x-10 gap-y-10 md:grid-cols-3">
        <section className="space-y-3">
          <h2 className="h2">{t("partners.interests")}</h2>
          {!enough || interests.every((i) => i.avg === null)
            ? hidden
            : interests
                .filter((i) => i.avg !== null)
                .sort((a, b) => b.avg! - a.avg!)
                .map((i) => (
                  <div key={i.d} className="space-y-0.5 text-sm">
                    <div className="flex justify-between">
                      <span>{catLabel(i.d)}</span>
                      <b className="tabular">{i.avg!.toFixed(1)}</b>
                    </div>
                    <div className="h-1.5 rounded-full bg-line">
                      <div className="h-1.5 rounded-full bg-brand" style={{ width: `${(i.avg! / 3) * 100}%` }} />
                    </div>
                  </div>
                ))}
        </section>

        <section className="space-y-3">
          <h2 className="h2">{t("partners.countries")}</h2>
          {countries.length === 0
            ? hidden
            : countries.map((c) => (
                <div key={c.label} className="flex justify-between text-sm">
                  <span>{c.label}</span>
                  <b className="tabular">{Math.round((c.count / explorers.length) * 100)}%</b>
                </div>
              ))}
        </section>

        <section className="space-y-3">
          <h2 className="h2">{t("partners.months")}</h2>
          {months.length === 0
            ? hidden
            : months.map((m) => (
                <div key={m.label} className="flex justify-between text-sm">
                  <span>{t(`partners.month.${m.label}` as TKey)}</span>
                  <b>{m.count}</b>
                </div>
              ))}
        </section>
      </div>

      <section className="appear space-y-4 border-t border-line pt-8">
        <h2 className="h2">{t("partners.guidedTitle")}</h2>
        {guided.length === 0 ? (
          <p className="text-sm text-muted">{t("partners.noData")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr>
                  <th className="py-1 pr-3">{t("partners.colCategory")}</th>
                  <th className="py-1 pr-3 text-right">{t("partners.colViews")}</th>
                  <th className="py-1 pr-3 text-right">{t("partners.colOpens")}</th>
                  <th className="py-1 pr-3 text-right">{t("partners.colBookings")}</th>
                  <th className="py-1 text-right">{t("partners.colConversion")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {guided.map((r) => {
                  const shown = r.booked >= MIN_GROUP_SIZE;
                  return (
                    <tr key={r.d}>
                      <td className="py-1.5 pr-3">{catLabel(r.d)}</td>
                      <td className="py-1.5 pr-3 text-right">{r.views}</td>
                      <td className="py-1.5 pr-3 text-right">{r.opens}</td>
                      <td className="py-1.5 pr-3 text-right">{shown ? r.booked : `< ${MIN_GROUP_SIZE}`}</td>
                      <td className="py-1.5 text-right">{shown && r.opens > 0 ? `${Math.round((r.booked / r.opens) * 100)}%` : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-muted">{t("partners.guidedHint")}</p>
      </section>

      <section className="appear space-y-4 border-t border-line pt-8">
        <h2 className="h2">{t("partners.spotsTitle")}</h2>
        {spotsByCat.length === 0 ? (
          <p className="text-sm text-muted">{t("partners.noData")}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {spotsByCat.map((s) => (
              <span key={s.d} className="chip">
                {catLabel(s.d)} · {s.n}
              </span>
            ))}
          </div>
        )}
        <p className="text-xs text-muted">{t("partners.spotsTotal", { n: spotsTotal })}</p>
      </section>

      <section className="appear space-y-6 border-t border-line pt-8">
        <h2 className="h2">{t("partners.questionnairesTitle")}</h2>
        {questionnaires.length === 0 && <p className="text-sm text-muted">{t("partners.noData")}</p>}
        {questionnaires.map(({ q, n, stats }) => (
          <div key={q.id} className="space-y-2 border-b border-line pb-6 last:border-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold">
                {q.title[lang]}
              </h3>
              <span className="text-xs text-muted">{n >= MIN_GROUP_SIZE ? t("partners.responses", { n }) : t("partners.hidden", { n: MIN_GROUP_SIZE })}</span>
            </div>
            {n >= MIN_GROUP_SIZE &&
              stats.map((s) => (
                <div key={s.question} className="text-sm">
                  <div className="text-muted">{s.question}</div>
                  {s.kind === "hidden" && <div className="text-xs text-muted">{t("partners.hidden", { n: MIN_GROUP_SIZE })}</div>}
                  {s.kind === "scale" && <b>{t("partners.avgScale", { avg: s.avg.toFixed(1) })}</b>}
                  {s.kind === "choice" && (
                    <div className="flex flex-wrap gap-1.5">
                      {s.shares.map((o) => (
                        <span key={o.option} className="chip">
                          {o.option} {o.pct}%
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
          </div>
        ))}
      </section>
    </div>
  );
}
