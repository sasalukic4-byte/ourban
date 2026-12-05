import Link from "next/link";
import { db } from "@/lib/db";
import { CITIES, isCity } from "@/lib/cities";
import { SURVEYS } from "@/lib/surveys";
import { aggregateSurvey, safeCounts, MIN_GROUP_SIZE, type Stat } from "@/lib/insights";
import { DIMENSION_LABELS, type Dimension } from "@/lib/matching";

/**
 * Demo of what a partner (agency, city tourist board, hotel chain) gets: anonymous aggregates only.
 * Every number here is computed from consenting users, and groups under MIN_GROUP_SIZE are hidden.
 */
export default async function PartnersPage({ searchParams }: PageProps<"/partners">) {
  const sp = await searchParams;
  const city = isCity(sp.city) ? sp.city : "Beograd";

  const [responses, requests, bookings] = await Promise.all([
    db.surveyResponse.findMany({ where: { city, user: { dataConsent: true } }, select: { surveyId: true, answers: true } }),
    db.tourRequest.findMany({
      where: { local: { city }, tourist: { dataConsent: true } },
      select: { matchScore: true, status: true, experience: { select: { category: true } }, tourist: { select: { country: true } } },
    }),
    db.agencyBooking.findMany({
      where: { tour: { agency: { city } }, tourist: { dataConsent: true } },
      select: { totalPrice: true, groupSize: true, tour: { select: { category: true } }, tourist: { select: { country: true } } },
    }),
  ]);

  const surveyStats = SURVEYS.map((s) => ({
    survey: s,
    stats: aggregateSurvey(s, responses.filter((r) => r.surveyId === s.id).map((r) => JSON.parse(r.answers) as Record<string, unknown>)),
    n: responses.filter((r) => r.surveyId === s.id).length,
  }));

  const interests = safeCounts([
    ...requests.map((r) => r.experience.category),
    ...bookings.map((b) => b.tour.category),
  ]).map((c) => ({ ...c, label: DIMENSION_LABELS[c.label as Dimension] ?? c.label }));
  const countries = safeCounts([...requests, ...bookings].map((x) => x.tourist.country ?? "nepoznato"));
  const avgMatch = requests.length >= MIN_GROUP_SIZE ? Math.round(requests.reduce((s, r) => s + r.matchScore, 0) / requests.length) : null;
  const completedShare =
    requests.length >= MIN_GROUP_SIZE ? Math.round((requests.filter((r) => r.status === "COMPLETED").length / requests.length) * 100) : null;
  const avgGroup = bookings.length >= MIN_GROUP_SIZE ? (bookings.reduce((s, b) => s + b.groupSize, 0) / bookings.length).toFixed(1) : null;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <span className="chip">🤝 Za partnere · demo</span>
        <h1 className="h1">Uvidi o gradu: {city}</h1>
        <p className="max-w-2xl text-muted">
          Ono što partneri dobijaju uz pretplatu: znanje lokalaca i ponašanje posetilaca, <b>isključivo zbirno i anonimno</b>.
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          {CITIES.map((c) => (
            <Link key={c} href={`/partners?city=${encodeURIComponent(c)}`} className={`rounded-full border px-3 py-1.5 text-sm ${c === city ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
              {c}
            </Link>
          ))}
        </div>
      </div>

      <div className="card grid gap-2 bg-green-50 text-xs text-ok md:grid-cols-4">
        <span>🔒 samo korisnici koji su dali saglasnost</span>
        <span>👥 grupe manje od {MIN_GROUP_SIZE} se ne prikazuju</span>
        <span>🚫 bez imena, kontakata i slobodnog teksta</span>
        <span>📊 nikad pojedinačni odgovori</span>
      </div>

      <section className="space-y-3">
        <h2 className="h2">Potražnja na platformi</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi label="Zahtevi lokalcima" value={requests.length >= MIN_GROUP_SIZE ? String(requests.length) : `< ${MIN_GROUP_SIZE}`} />
          <Kpi label="Prosečan match" value={avgMatch !== null ? `${avgMatch}%` : "—"} />
          <Kpi label="Održane ture" value={completedShare !== null ? `${completedShare}%` : "—"} />
          <Kpi label="Prosečna grupa (agencije)" value={avgGroup ?? "—"} />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Bars title="Šta posetioci traže" rows={interests.map((i) => ({ label: i.label, value: i.count }))} />
          <Bars title="Odakle dolaze" rows={countries.map((c) => ({ label: c.label, value: c.count }))} />
        </div>
      </section>

      {surveyStats.map(({ survey, stats, n }) => (
        <section key={survey.id} className="space-y-3">
          <h2 className="h2">{survey.emoji} {survey.title} <span className="text-sm font-normal text-muted">· {n} lokalaca</span></h2>
          <div className="grid gap-4 md:grid-cols-2">
            {stats.map((s) => <StatCard key={s.question} stat={s} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <div className="text-xs text-muted">{label}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}

function Bars({ title, rows }: { title: string; rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="card space-y-2">
      <div className="font-semibold">{title}</div>
      {rows.length === 0 && <p className="text-xs text-muted">Premalo podataka za prikaz (zaštita privatnosti).</p>}
      {rows.map((r) => (
        <div key={r.label} className="text-sm">
          <div className="flex justify-between"><span>{r.label}</span><span className="text-muted">{r.value}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full bg-brand" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

function StatCard({ stat }: { stat: Stat }) {
  return (
    <div className="card space-y-2">
      <div className="text-sm font-semibold">{stat.question}</div>
      {stat.kind === "hidden" && <p className="text-xs text-muted">🔒 Skriveno: manje od {MIN_GROUP_SIZE} odgovora.</p>}
      {stat.kind === "scale" && (
        <div className="flex items-end gap-2">
          <span className="text-3xl font-bold text-brand">{stat.avg}</span>
          <span className="pb-1 text-sm text-muted">/ 5 · {stat.n} odgovora</span>
        </div>
      )}
      {stat.kind === "choice" &&
        stat.shares.filter((s) => s.pct > 0).map((s) => (
          <div key={s.option} className="text-sm">
            <div className="flex justify-between"><span>{s.option}</span><span className="text-muted">{s.pct}%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full bg-ink" style={{ width: `${s.pct}%` }} /></div>
          </div>
        ))}
    </div>
  );
}
