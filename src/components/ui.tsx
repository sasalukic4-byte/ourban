"use client";

/**
 * Small shared UI pieces, following the Ourban brand guide:
 * match = lime fill with dark text and the percentage; verified = Deep Teal with a shield and text;
 * statuses = color fill with white text and always an icon; neutral chips for interests and categories.
 * Client components so they can translate with useT() anywhere.
 */
import type { ReactNode } from "react";
import { useT } from "@/i18n/client";
import { formatMonthYear } from "@/i18n/format";
import { parseLanguages, type Dimension } from "@/lib/matching";
import type { Badge } from "@/lib/rules";
import type { TKey } from "@/i18n/dictionaries";

type IconName = "check" | "clock" | "x" | "info" | "shield" | "alert";

/** Line icons for statuses: information is never carried by color alone. */
export function StatusIcon({ name, size = 14 }: { name: IconName; size?: number }) {
  const d: Record<IconName, ReactNode> = {
    check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </>
    ),
    x: <path d="M7 7l10 10M17 7L7 17" />,
    info: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 11v5.5M12 7.8v.2" />
      </>
    ),
    shield: (
      <>
        <path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z" />
        <path d="M8.8 12l2.2 2.2 4.2-4.4" />
      </>
    ),
    alert: (
      <>
        <path d="M12 3.5l9 16H3z" />
        <path d="M12 10v4.5M12 17.2v.2" />
      </>
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      {d[name]}
    </svg>
  );
}

/** Status pill: fill color, white text, icon. */
function StatusPill({ tone, icon, children }: { tone: "success" | "warning" | "error" | "info" | "verified" | "neutral"; icon: IconName; children: ReactNode }) {
  const cls = {
    success: "bg-success text-white",
    warning: "bg-warning text-white",
    error: "bg-error text-white",
    info: "bg-info text-white",
    verified: "bg-verified text-white",
    neutral: "bg-muted text-surface",
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap ${cls}`}>
      <StatusIcon name={icon} size={13} />
      {children}
    </span>
  );
}

/** Match: lime with dark text, always with the percentage ("92% poklapanje"). */
export function MatchBadge({ score, size = "md" }: { score: number; size?: "md" | "lg" }) {
  const { t } = useT();
  return (
    <div className={`flex shrink-0 flex-col items-center justify-center rounded-pill bg-lime text-on-lime ${size === "lg" ? "h-24 w-24" : "h-20 w-20"}`}>
      <span className={`tabular font-display font-bold ${size === "lg" ? "text-2xl" : "text-lg leading-6"}`}>{score}%</span>
      <span className="text-xs leading-4 font-semibold">{t("common.match")}</span>
    </div>
  );
}

export function ForYouBadge({ pct }: { pct: number | null }) {
  const { t } = useT();
  if (pct === null) return null;
  return <span className="tabular rounded-pill bg-lime px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap text-on-lime">{t("common.forYou", { n: pct })}</span>;
}

/** Verification level 0-3. */
export function LevelBadge({ level }: { level: number }) {
  const { t } = useT();
  const l = Math.max(0, Math.min(3, level)) as 0 | 1 | 2 | 3;
  if (l >= 2) return <StatusPill tone="verified" icon="shield">{t(`common.level.${l}`)}</StatusPill>;
  return (
    <span className="inline-flex items-center gap-1 rounded-pill border border-line bg-surface px-2.5 py-1 text-xs leading-4 font-semibold text-muted">
      {t(`common.level.${l}`)}
    </span>
  );
}

/**
 * Level 2 label visible at first glance on both sides: "Identitet proveren · mart 2027"
 * (paths A and B) or "Dokument proveren · ..." (document only). Below level 2 falls back to LevelBadge.
 */
export function VerifiedBadge({ level, path, at }: { level: number; path?: string | null; at?: Date | string | null }) {
  const { t, lang } = useT();
  if (level < 2 || !path) return <LevelBadge level={level} />;
  const date = at ? formatMonthYear(new Date(at), lang) : "";
  const doc = path === "DOC";
  return (
    <span title={t("golocal.verified.tooltip")} className="cursor-help">
      <StatusPill tone={doc ? "info" : "verified"} icon="shield">
        {t(doc ? "golocal.verified.document" : "golocal.verified.identity", { date })}
      </StatusPill>
    </span>
  );
}

/** Founding Ourbanite: a highlighted label, so lime fill with dark text. */
export function FoundingBadge({ short = false }: { short?: boolean }) {
  const { t } = useT();
  return (
    <span className="inline-flex items-center gap-1 rounded-pill bg-lime px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap text-on-lime">
      {t(short ? "common.badge.foundingShort" : "common.badge.founding")}
    </span>
  );
}

export function Stars({ avg, count }: { avg: number; count: number }) {
  const { t } = useT();
  if (count === 0) return <span className="text-xs text-muted">{t("common.noReviews")}</span>;
  return (
    <span className="tabular text-sm">
      ★ <b>{avg.toFixed(1)}</b> <span className="text-muted">({count})</span>
    </span>
  );
}

export function Languages({ value }: { value: string }) {
  const { t } = useT();
  return <span className="text-xs text-muted">{parseLanguages(value).map((l) => t(`common.lang.${l}` as TKey)).join(", ")}</span>;
}

/** Neutral chip: interests and categories. */
export function CategoryChip({ category }: { category: string }) {
  const { t } = useT();
  const d = category as Dimension;
  return <span className="chip">{t(`common.cat.${d}` as TKey)}</span>;
}

export function BadgeChips({ badges }: { badges: Badge[] }) {
  const { t } = useT();
  if (badges.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {badges.map((b) => (
        <span key={b} className="chip">
          {t(`common.badge.${b}`)}
        </span>
      ))}
    </span>
  );
}

const MEETUP_STATUS: Record<string, { tone: "success" | "warning" | "error" | "info" | "neutral"; icon: IconName }> = {
  PENDING: { tone: "warning", icon: "clock" },
  PROPOSED: { tone: "info", icon: "info" },
  CONFIRMED: { tone: "success", icon: "check" },
  COMPLETED: { tone: "neutral", icon: "check" },
  DECLINED: { tone: "error", icon: "x" },
  CANCELLED: { tone: "error", icon: "x" },
  NO_SHOW: { tone: "error", icon: "x" },
};

export function MeetupStatusBadge({ status }: { status: string }) {
  const { t } = useT();
  const s = MEETUP_STATUS[status] ?? { tone: "neutral" as const, icon: "info" as const };
  return <StatusPill tone={s.tone} icon={s.icon}>{t(`common.meetupStatus.${status}` as TKey)}</StatusPill>;
}

const BOOKING_STATUS: Record<string, { tone: "success" | "warning" | "error" | "neutral"; icon: IconName }> = {
  PENDING: { tone: "warning", icon: "clock" },
  CONFIRMED: { tone: "success", icon: "check" },
  REJECTED: { tone: "error", icon: "x" },
  CANCELLED: { tone: "neutral", icon: "x" },
};

export function BookingStatusBadge({ status }: { status: string }) {
  const { t } = useT();
  const s = BOOKING_STATUS[status] ?? { tone: "neutral" as const, icon: "info" as const };
  return <StatusPill tone={s.tone} icon={s.icon}>{t(`common.bookingStatus.${status}` as TKey)}</StatusPill>;
}

/**
 * Notice box. Status colors are never text on the light background, so the box is a raised card
 * with ink text and a filled status icon. tone: info | ok | warn | danger
 */
export function Notice({ tone = "info", children }: { tone?: "info" | "ok" | "warn" | "danger"; children: ReactNode }) {
  const s = {
    info: { bg: "bg-info", icon: "info" as const },
    ok: { bg: "bg-success", icon: "check" as const },
    warn: { bg: "bg-warning", icon: "alert" as const },
    danger: { bg: "bg-error", icon: "x" as const },
  }[tone];
  return (
    <div role={tone === "danger" ? "alert" : undefined} className="flex items-start gap-3 rounded-lg border border-line bg-raised p-4 text-sm text-ink">
      <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-pill text-white ${s.bg}`}>
        <StatusIcon name={s.icon} size={14} />
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
