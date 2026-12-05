import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { blockedIds, publicUserFields, statsFor } from "@/lib/queries";
import { getT } from "@/i18n/server";
import { formatDate, formatDateTime } from "@/i18n/format";
import { CategoryChip, Languages, MeetupStatusBadge, Notice, VerifiedBadge } from "@/components/ui";
import { trustFields } from "@/lib/golocal";
import { Avatar } from "@/components/avatar";
import type { TKey } from "@/i18n/dictionaries";

const ACTIVE = ["PENDING", "PROPOSED", "CONFIRMED"];

export default async function MeetupsPage({ searchParams }: PageProps<"/meetups">) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const { t, lang } = await getT();
  const sp = await searchParams;
  const isInsider = user.role === "INSIDER";

  const [meetups, blocked] = await Promise.all([
    db.meetup.findMany({
      where: isInsider ? { insiderId: user.id } : { explorerId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        explorer: { select: { ...publicUserFields, ...trustFields } },
        insider: { select: { ...publicUserFields, ...trustFields } },
        place: { select: { name: true } },
        _count: { select: { messages: true } },
      },
    }),
    blockedIds(user.id),
  ]);
  const visible = meetups.filter((m) => !blocked.has(isInsider ? m.explorerId : m.insiderId));
  // Insider inbox: what the Insider sees about an Explorer before accepting.
  const explorerStats = isInsider ? await statsFor([...new Set(visible.map((m) => m.explorerId))]) : new Map();

  const active = visible.filter((m) => ACTIVE.includes(m.status));
  const past = visible.filter((m) => !ACTIVE.includes(m.status));

  const card = (m: (typeof visible)[number]) => {
    const other = isInsider ? m.explorer : m.insider;
    const s = isInsider ? explorerStats.get(m.explorerId) : null;
    return (
      <Link key={m.id} href={`/meetups/${m.id}`} className="card flex gap-4 hover:bg-brand-tint">
        <Avatar src={other.avatar} name={other.name} size={52} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="h3">{other.name}</h3>
          <MeetupStatusBadge status={m.status} />
          <VerifiedBadge level={other.verificationLevel} path={other.verificationPath} at={other.verifiedAt} />
          {isInsider && (
            <span className={m.groupSize > 1 ? "rounded-pill bg-brand-tint px-2.5 py-1 text-xs leading-4 font-semibold text-on-brand-tint" : "chip"}>
              {t("meetups.inbox.group", { n: m.groupSize })}
            </span>
          )}
          {m.matchScore > 0 && <span className="chip">{t("meetups.inbox.match", { n: m.matchScore })}</span>}
          <span className="ml-auto text-sm font-semibold text-brand">{t("meetups.open")}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span>{m.startsAt ? formatDateTime(m.startsAt, lang) : formatDate(m.requestedDate, lang)}</span>
          {m.place && <span>{m.place.name}</span>}
          <CategoryChip category={m.topic} />
          <span>{t(`common.style.${m.style}` as TKey)}</span>
          {!isInsider && <span>{t("meetups.group", { n: m.groupSize })}</span>}
          <span>💬 {m._count.messages}</span>
        </div>
        {isInsider && s && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            {other.country && <span>{t("meetups.inbox.country", { country: other.country })}</span>}
            {other.linkedProfile && <span>{t("meetups.inbox.linked")}</span>}
            <span>{s.held > 0 ? t("meetups.inbox.earlier", { n: s.held }) : t("meetups.inbox.newGuest")}</span>
            {s.reviewCount > 0 && <span>★ {t("meetups.inbox.rating", { avg: s.avgRating.toFixed(1) })}</span>}
            <Languages value={other.languages} />
          </div>
        )}
        {isInsider && m.status === "PENDING" && (
          <>
            <p className="line-clamp-2 text-sm">“{m.message}”</p>
            <p className="text-xs text-muted">{t("meetups.inbox.askFirst")}</p>
          </>
        )}
        </div>
      </Link>
    );
  };

  return (
    <div className="space-y-12">
      <header className="appear space-y-2">
        <h1 className="h1">{isInsider ? t("meetups.insiderTitle") : t("meetups.title")}</h1>
      </header>
      {sp.blocked === "1" && <Notice tone="ok">{t("meetups.block.done")}</Notice>}
      {visible.length === 0 && (
        <div className="appear space-y-4 py-6 text-muted">
          <p className="display text-ink">{t("meetups.empty")}</p>
          {isInsider ? (
            <p>{t("meetups.emptyInsider")}</p>
          ) : (
            <>
              <p>{t("meetups.emptyExplorer")}</p>
              <Link href="/go-local" className="btn-primary">{t("meetups.emptyCta")}</Link>
            </>
          )}
        </div>
      )}
      {active.length > 0 && (
        <section className="appear space-y-3">
          <h2 className="h2">{t("meetups.active")}</h2>
          {active.map(card)}
        </section>
      )}
      {past.length > 0 && (
        <section className="appear space-y-3">
          <h2 className="h2">{t("meetups.past")}</h2>
          {past.map(card)}
        </section>
      )}
    </div>
  );
}
