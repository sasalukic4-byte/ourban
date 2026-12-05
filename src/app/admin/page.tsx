import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getQuestionnaire } from "@/lib/questionnaires";
import { END_CHECK_ESCALATE_MIN, isSuspended } from "@/lib/rules";
import { getT, type T } from "@/i18n/server";
import { formatDate, formatDateTime } from "@/i18n/format";
import type { Lang } from "@/i18n/names";
import type { TKey } from "@/i18n/dictionaries";
import { Avatar } from "@/components/avatar";
import { CategoryChip, Notice, StatusIcon } from "@/components/ui";
import {
  decideAgency,
  decideQuestionnaire,
  decideReport,
  decideSpot,
  editSpot,
  penalizeContent,
  resolveIncident,
  resolveMissedCheck,
  resolveReview,
  resolveTicket,
} from "../actions/admin";

function escalateBefore() {
  return new Date(Date.now() - END_CHECK_ESCALATE_MIN * 60_000);
}

function Section({ title, count, children, t }: { title: string; count: number; children: React.ReactNode; t: T }) {
  return (
    <section className="appear space-y-3">
      <h2 className="h2">
        {title} <span className="text-base font-normal text-muted">({count})</span>
      </h2>
      {count === 0 ? <p className="text-sm text-muted">{t("admin.empty")}</p> : <div className="divide-y divide-line border-y border-line">{children}</div>}
    </section>
  );
}

function ApproveReject({ action, id, t }: { action: (fd: FormData) => Promise<void>; id: string; t: T }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="decision" value="approve" />
        <button className="btn-ok py-1.5!">
          <StatusIcon name="check" />
          {t("admin.approve")}
        </button>
      </form>
      <form action={action} className="flex flex-1 gap-2">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="decision" value="reject" />
        <input name="reason" placeholder={t("admin.reason")} className="input py-1.5" maxLength={300} />
        <button className="btn-ghost py-1.5!">{t("admin.reject")}</button>
      </form>
    </div>
  );
}

/** "Lažan ili plaćen unos": rejects the entry and removes all of the author's content points. */
function Penalize({ id, kind, t }: { id: string; kind: "spot" | "questionnaire"; t: T }) {
  return (
    <form action={penalizeContent}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="kind" value={kind} />
      <button className="btn py-1.5! bg-error text-white hover:opacity-90" title={t("admin.penaltyHint")}>
        <StatusIcon name="alert" />
        {t("admin.penalty")}
      </button>
    </form>
  );
}

function Resolve({ action, id, t }: { action: (fd: FormData) => Promise<void>; id: string; t: T }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button className="btn-ghost py-1.5!">{t("admin.resolve")}</button>
    </form>
  );
}

function answerText(qid: string, answers: Record<string, unknown>, lang: Lang) {
  const q = getQuestionnaire(qid);
  if (!q) return [];
  return q.questions.map((question) => {
    const v = answers[question.id];
    let value = v === undefined ? "—" : String(v);
    if (question.type === "choice") value = question.options.find((o) => o.id === v)?.label[lang] ?? value;
    if (question.type === "scale" && v !== undefined) value = `${v}/5`;
    return { label: question.text[lang], value };
  });
}

export default async function AdminPage() {
  await requireUser("ADMIN");
  const { t, lang } = await getT();
  const party = { select: { id: true, name: true, avatar: true, role: true, suspendedUntil: true } } as const;

  const [agencies, spots, questionnaires, reviews, reports, incidents, missed, tickets] = await Promise.all([
    db.agency.findMany({ where: { status: "PENDING" }, include: { owner: { select: { name: true, email: true } }, _count: { select: { tours: true } } } }),
    db.hiddenSpot.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { author: { select: { name: true } } } }),
    db.questionnaireResponse.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { user: { select: { name: true } } } }),
    db.review.findMany({ where: { flagged: true, resolvedAt: null }, include: { author: party, target: party } }),
    db.report.findMany({ where: { status: "OPEN" }, orderBy: { createdAt: "asc" }, include: { reporter: party, target: party } }),
    db.safetyIncident.findMany({
      where: { resolvedAt: null },
      orderBy: { createdAt: "desc" },
      include: { user: party, meetup: { select: { explorer: { select: { name: true } }, insider: { select: { name: true } } } } },
    }),
    db.meetup.findMany({
      where: { status: { in: ["CONFIRMED", "COMPLETED"] }, explorerCheckIn: { not: null }, endCheckOkAt: null, endsAt: { lt: escalateBefore() } },
      include: { explorer: { select: { name: true } }, insider: { select: { name: true } } },
    }),
    db.supportTicket.findMany({ where: { resolvedAt: null }, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } }),
  ]);
  const openByTarget = new Map<string, number>();
  for (const r of reports) openByTarget.set(r.targetId, (openByTarget.get(r.targetId) ?? 0) + 1);

  return (
    <div className="space-y-12">
      <header className="appear flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h1">{t("admin.title")}</h1>
        </div>
        <Link href="/admin/metrics" className="btn-primary">{t("admin.metricsLink")}</Link>
      </header>

      <Notice tone="danger">
        <section className="space-y-2">
          <h2 className="font-semibold">{t("admin.procedure.title")}</h2>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {(["contact", "suspend", "police", "note", "spokesperson"] as const).map((k) => (
              <li key={k}>{t(`admin.procedure.${k}`)}</li>
            ))}
          </ol>
        </section>
      </Notice>

      <Section title={`${t("admin.sections.incidents")}`} count={incidents.length + missed.length} t={t}>
        {incidents.map((i) => (
          <div key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-5">
            <div>
              <div className="flex items-center gap-2 font-semibold">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-pill bg-error text-white">
                  <StatusIcon name="alert" size={14} />
                </span>
                {t(`admin.incidentKinds.${i.kind}` as TKey)}
              </div>
              <div className="text-sm text-muted">
                <span className="inline-flex items-center gap-1.5 align-middle"><Avatar src={i.user.avatar} name={i.user.name} size={24} />{i.user.name}</span>
                {i.meetup && ` · ${t("admin.meetupBetween", { explorer: i.meetup.explorer.name, insider: i.meetup.insider.name })}`} · {formatDateTime(i.createdAt, lang)}
              </div>
            </div>
            <Resolve action={resolveIncident} id={i.id} t={t} />
          </div>
        ))}
        {missed.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-5">
            <div>
              <div className="flex items-center gap-2 font-semibold">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-pill bg-warning text-white">
                  <StatusIcon name="clock" size={14} />
                </span>
                {t("admin.missedCheck", { time: m.endsAt ? formatDateTime(m.endsAt, lang) : "" })}
              </div>
              <div className="text-sm text-muted">
                {t("admin.meetupBetween", { explorer: m.explorer.name, insider: m.insider.name })} · {t("admin.trustedNotified")}
              </div>
            </div>
            <Resolve action={resolveMissedCheck} id={m.id} t={t} />
          </div>
        ))}
      </Section>

      <Section title={`${t("admin.sections.reports")}`} count={reports.length} t={t}>
        {reports.map((r) => (
          <div key={r.id} className="space-y-2 py-5">
            <div className="flex flex-wrap items-center gap-2">
              <Avatar src={r.target.avatar} name={r.target.name} size={32} />
              <span className="font-semibold">{t("admin.report", { reporter: r.reporter.name, target: r.target.name })}</span>
              {isSuspended(r.target) && <span className="inline-flex items-center gap-1 rounded-pill bg-error px-2.5 py-1 text-xs leading-4 font-semibold text-white"><StatusIcon name="x" size={13} />{t("admin.suspended")}</span>}
            </div>
            <div className="text-sm">{t("admin.reportReason", { reason: r.reason })}</div>
            {r.details && <p className="rounded-sm bg-surface p-2 text-sm text-muted">{r.details}</p>}
            <div className="text-xs text-muted">{t("admin.openReports", { n: openByTarget.get(r.targetId) ?? 1 })}</div>
            <div className="flex gap-2">
              <form action={decideReport}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="decision" value="dismiss" />
                <button className="btn-ghost py-1.5!">{t("admin.dismiss")}</button>
              </form>
              <form action={decideReport}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="decision" value="ban" />
                <button className="btn py-1.5! bg-error text-white hover:opacity-90">
                  <StatusIcon name="x" />
                  {t("admin.ban")}
                </button>
              </form>
            </div>
          </div>
        ))}
      </Section>

      <Section title={`${t("admin.sections.reviews")}`} count={reviews.length} t={t}>
        {reviews.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-5">
            <div className="space-y-1">
              <div className="font-semibold">{t("admin.review", { author: r.author.name, target: r.target.name })}</div>
              <div className="text-sm">
                {t("admin.reviewScores", { p: r.punctuality, c: r.communication, s: r.safety, m: r.profileMatch })}
              </div>
              {r.comment && <p className="text-sm text-muted">„{r.comment}“</p>}
            </div>
            <Resolve action={resolveReview} id={r.id} t={t} />
          </div>
        ))}
      </Section>

      <Section title={`${t("admin.sections.licenses")}`} count={agencies.length} t={t}>
        {agencies.map((a) => (
          <div key={a.id} className="space-y-2 py-5">
            <div className="font-semibold">
              {a.logo} {a.name} · {a.city}
            </div>
            <div className="text-sm text-muted">
              {t("admin.license", { n: a.licenseNo })} · {t(`admin.licenseKind.${a.licenseKind}` as TKey)} · {t("admin.owner", { name: a.owner?.name ?? "—" })} ·{" "}
              {t("admin.tours", { n: a._count.tours })}
            </div>
            <div className="text-xs">
              {a.licenseExpiresAt ? t("admin.licenseExpires", { date: formatDate(a.licenseExpiresAt, lang) }) : t("admin.licenseNoExpiry")}
            </div>
            <p className="rounded-sm bg-surface p-2 text-xs text-muted">{t("admin.aprHint")}</p>
            {a.description && <p className="text-sm">{a.description}</p>}
            <ApproveReject action={decideAgency} id={a.id} t={t} />
          </div>
        ))}
      </Section>

      <Section title={`${t("admin.sections.spots")}`} count={spots.length} t={t}>
        {spots.map((s) => (
          <div key={s.id} className="space-y-2 py-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-2xl">{s.photo}</span>
              <span className="font-semibold">{s.title}</span>
              <CategoryChip category={s.category} />
            </div>
            <div className="text-xs text-muted">{t("admin.author", { name: s.author.name, area: s.area, city: s.city })}</div>
            <p className="text-sm">{s.description}</p>
            {s.autoFlags && (
              <p className="flex items-start gap-2 rounded-sm bg-surface p-2 text-xs text-ink">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-pill bg-warning text-white">
                  <StatusIcon name="alert" size={12} />
                </span>
                {t("admin.autoFlags")}{" "}
                {s.autoFlags
                  .split(",")
                  .filter(Boolean)
                  .map((f) => t(`admin.flags.${f}` as TKey))
                  .join(", ")}
              </p>
            )}
            <details className="text-sm">
              <summary className="cursor-pointer font-semibold">{t("admin.edit")}</summary>
              <form action={editSpot} className="mt-2 space-y-2">
                <input type="hidden" name="id" value={s.id} />
                <input name="title" defaultValue={s.title} required minLength={4} maxLength={80} className="input" aria-label={t("admin.editTitle")} />
                <textarea name="description" defaultValue={s.description} required minLength={20} maxLength={800} className="input min-h-20" aria-label={t("admin.editDescription")} />
                <button className="btn-ghost py-1.5!">{t("admin.saveEdit")}</button>
              </form>
            </details>
            <ApproveReject action={decideSpot} id={s.id} t={t} />
            <Penalize id={s.id} kind="spot" t={t} />
          </div>
        ))}
      </Section>

      <Section title={`${t("admin.sections.questionnaires")}`} count={questionnaires.length} t={t}>
        {questionnaires.map((q) => {
          const def = getQuestionnaire(q.questionnaireId);
          let answers: Record<string, unknown> = {};
          try {
            answers = JSON.parse(q.answers) as Record<string, unknown>;
          } catch {
            /* broken JSON: show nothing */
          }
          return (
            <div key={q.id} className="space-y-2 py-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">
                  {def?.title[lang] ?? q.questionnaireId}
                </span>
                <span className="text-xs text-muted">
                  {q.user.name} · {q.city} · {t("admin.points", { n: q.points })}
                </span>
              </div>
              <dl className="space-y-1 text-sm">
                {answerText(q.questionnaireId, answers, lang).map((a) => (
                  <div key={a.label}>
                    <dt className="text-xs text-muted">{a.label}</dt>
                    <dd>{a.value}</dd>
                  </div>
                ))}
              </dl>
              <ApproveReject action={decideQuestionnaire} id={q.id} t={t} />
              <Penalize id={q.id} kind="questionnaire" t={t} />
            </div>
          );
        })}
      </Section>

      <Section title={`${t("admin.sections.tickets")}`} count={tickets.length} t={t}>
        {tickets.map((tk) => (
          <div key={tk.id} className="flex flex-wrap items-center justify-between gap-3 py-5">
            <div>
              <div className="text-xs text-muted">
                {t("admin.ticket", { name: tk.user.name, topic: tk.topic })} · {formatDateTime(tk.createdAt, lang)}
              </div>
              <p className="text-sm">{tk.question}</p>
            </div>
            <Resolve action={resolveTicket} id={tk.id} t={t} />
          </div>
        ))}
      </Section>
    </div>
  );
}
