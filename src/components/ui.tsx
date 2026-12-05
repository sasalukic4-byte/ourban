import { DIMENSION_EMOJI, DIMENSION_LABELS, LANGUAGE_LABELS, parseLanguages, type Dimension } from "@/lib/matching";

export function MatchBadge({ score, size = "md" }: { score: number; size?: "md" | "lg" }) {
  const color = score >= 75 ? "bg-ok" : score >= 50 ? "bg-brand" : "bg-muted";
  return (
    <div
      className={`${color} flex shrink-0 flex-col items-center justify-center rounded-full text-white ${size === "lg" ? "h-20 w-20" : "h-14 w-14"}`}
      title="Procenat poklapanja interesovanja"
    >
      <span className={size === "lg" ? "text-2xl font-bold" : "text-lg font-bold"}>{score}%</span>
      <span className="text-[9px] uppercase tracking-wide opacity-90">match</span>
    </div>
  );
}

export function VerifiedBadge({ verified }: { verified: boolean }) {
  if (!verified) return <span className="text-xs text-muted">nije verifikovan</span>;
  return <span className="inline-flex items-center gap-1 text-xs font-medium text-ok">✔ verifikovan identitet</span>;
}

export function Stars({ avg, count }: { avg: number; count: number }) {
  if (count === 0) return <span className="text-xs text-muted">još nema ocena</span>;
  return (
    <span className="text-sm">
      <span className="text-amber-500">★</span> <b>{avg.toFixed(1)}</b> <span className="text-muted">({count})</span>
    </span>
  );
}

export function Languages({ value }: { value: string }) {
  return (
    <span className="text-xs text-muted">
      🗣 {parseLanguages(value).map((l) => LANGUAGE_LABELS[l] ?? l).join(", ")}
    </span>
  );
}

export function CategoryChip({ category }: { category: string }) {
  const d = category as Dimension;
  return (
    <span className="chip">
      {DIMENSION_EMOJI[d] ?? "📍"} {DIMENSION_LABELS[d] ?? category}
    </span>
  );
}

const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "Čeka odgovor", cls: "bg-amber-100 text-amber-800" },
  ACCEPTED: { label: "Prihvaćeno, čeka plaćanje", cls: "bg-blue-100 text-blue-800" },
  PAID: { label: "Plaćeno, dogovoreno", cls: "bg-green-100 text-green-800" },
  COMPLETED: { label: "Završeno", cls: "bg-stone-200 text-stone-700" },
  DECLINED: { label: "Odbijeno", cls: "bg-red-100 text-red-800" },
  CANCELLED: { label: "Otkazano", cls: "bg-red-100 text-red-800" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, cls: "bg-stone-100" };
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${s.cls}`}>{s.label}</span>;
}

export function formatDate(d: Date) {
  return d.toLocaleDateString("sr-Latn-RS", { weekday: "short", day: "numeric", month: "long" });
}

export function formatDuration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}min` : `${h}h`;
}
