"use client";

/** Small shared UI pieces. Client components so they can translate with useT() anywhere. */
import { useT } from "@/i18n/client";
import { DIMENSION_EMOJI, parseLanguages, type Dimension } from "@/lib/matching";
import { BADGE_EMOJI, type Badge } from "@/lib/rules";
import type { TKey } from "@/i18n/dictionaries";

export function MatchBadge({ score, size = "md" }: { score: number; size?: "md" | "lg" }) {
  const { t } = useT();
  const color = score >= 75 ? "bg-ok" : score >= 50 ? "bg-brand" : "bg-muted";
  return (
    <div className={`${color} flex shrink-0 flex-col items-center justify-center rounded-full text-white ${size === "lg" ? "h-20 w-20" : "h-14 w-14"}`}>
      <span className={size === "lg" ? "text-2xl font-bold" : "text-lg font-bold"}>{score}%</span>
      <span className="text-[9px] uppercase tracking-wide opacity-90">{t("common.match")}</span>
    </div>
  );
}

export function ForYouBadge({ pct }: { pct: number | null }) {
  const { t } = useT();
  if (pct === null) return null;
  const color = pct >= 75 ? "bg-ok" : pct >= 50 ? "bg-brand" : "bg-muted";
  return <span className={`${color} rounded-full px-2.5 py-1 text-xs font-bold text-white`}>{t("common.forYou", { n: pct })}</span>;
}

/** Verification level 0-3. */
export function LevelBadge({ level }: { level: number }) {
  const { t } = useT();
  const l = Math.max(0, Math.min(3, level)) as 0 | 1 | 2 | 3;
  const cls = l >= 2 ? "bg-green-50 text-ok border-green-200" : "bg-stone-50 text-muted border-line";
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${cls}`}>{l >= 2 ? "✔" : "•"} {t(`common.level.${l}`)}</span>;
}

/**
 * Level 2 label visible at first glance on both sides: "Identitet proveren · mart 2027"
 * (paths A and B) or "Dokument proveren · ..." (document only). Below level 2 falls back to LevelBadge.
 */
export function VerifiedBadge({ level, path, at }: { level: number; path?: string | null; at?: Date | string | null }) {
  const { t, lang } = useT();
  if (level < 2 || !path) return <LevelBadge level={level} />;
  const date = at ? new Date(at).toLocaleDateString(lang === "sr" ? "sr-Latn-RS" : "en-GB", { month: "long", year: "numeric" }) : "";
  const doc = path === "DOC";
  const cls = doc ? "border-sky-200 bg-sky-50 text-sky-900" : "border-green-200 bg-green-50 text-ok";
  return (
    <span title={t("golocal.verified.tooltip")} className={`inline-flex cursor-help items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${cls}`}>
      {doc ? "📄" : "✔"} {t(doc ? "golocal.verified.document" : "golocal.verified.identity", { date })} <span aria-hidden className="opacity-60">ⓘ</span>
    </span>
  );
}

export function FoundingBadge({ short = false }: { short?: boolean }) {
  const { t } = useT();
  return <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">⭐ {t(short ? "common.badge.foundingShort" : "common.badge.founding")}</span>;
}

export function Stars({ avg, count }: { avg: number; count: number }) {
  const { t } = useT();
  if (count === 0) return <span className="text-xs text-muted">{t("common.noReviews")}</span>;
  return (
    <span className="text-sm">
      <span className="text-amber-500">★</span> <b>{avg.toFixed(1)}</b> <span className="text-muted">({count})</span>
    </span>
  );
}

export function Languages({ value }: { value: string }) {
  const { t } = useT();
  return <span className="text-xs text-muted">🗣 {parseLanguages(value).map((l) => t(`common.lang.${l}` as TKey)).join(", ")}</span>;
}

export function CategoryChip({ category }: { category: string }) {
  const { t } = useT();
  const d = category as Dimension;
  return (
    <span className="chip">
      {DIMENSION_EMOJI[d] ?? "📍"} {t(`common.cat.${d}` as TKey)}
    </span>
  );
}

export function BadgeChips({ badges }: { badges: Badge[] }) {
  const { t } = useT();
  if (badges.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {badges.map((b) => (
        <span key={b} className="rounded-full border border-line bg-white px-2 py-0.5 text-xs">
          {BADGE_EMOJI[b]} {t(`common.badge.${b}`)}
        </span>
      ))}
    </span>
  );
}

const MEETUP_CLS: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  PROPOSED: "bg-sky-100 text-sky-800",
  CONFIRMED: "bg-green-100 text-green-800",
  COMPLETED: "bg-stone-200 text-stone-700",
  DECLINED: "bg-red-100 text-red-800",
  CANCELLED: "bg-red-100 text-red-800",
  NO_SHOW: "bg-red-100 text-red-800",
};

export function MeetupStatusBadge({ status }: { status: string }) {
  const { t } = useT();
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${MEETUP_CLS[status] ?? "bg-stone-100"}`}>{t(`common.meetupStatus.${status}` as TKey)}</span>;
}

const BOOKING_CLS: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
  CANCELLED: "bg-stone-200 text-stone-600 line-through",
};

export function BookingStatusBadge({ status }: { status: string }) {
  const { t } = useT();
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${BOOKING_CLS[status] ?? "bg-stone-100"}`}>{t(`common.bookingStatus.${status}` as TKey)}</span>;
}

/** Simple notice box. tone: info | ok | warn | danger */
export function Notice({ tone = "info", children }: { tone?: "info" | "ok" | "warn" | "danger"; children: React.ReactNode }) {
  const cls = {
    info: "border-sky-200 bg-sky-50 text-sky-900",
    ok: "border-green-200 bg-green-50 text-green-900",
    warn: "border-amber-200 bg-amber-50 text-amber-900",
    danger: "border-red-200 bg-red-50 text-red-900",
  }[tone];
  return <div className={`rounded-2xl border p-4 text-sm ${cls}`}>{children}</div>;
}
