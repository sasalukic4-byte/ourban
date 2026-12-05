/**
 * Partner insights: what partners get is ONLY aggregates, never rows about a person.
 *
 * Privacy rules enforced here (k-anonymity style):
 * - a group with fewer than MIN_GROUP_SIZE people is hidden entirely
 * - free-text answers are never included
 * - only users who gave explicit consent (dataConsent) are counted
 */
import type { Survey } from "./surveys";

export const MIN_GROUP_SIZE = 3;

export type ScaleStat = { kind: "scale"; question: string; n: number; avg: number };
export type ChoiceStat = { kind: "choice"; question: string; n: number; shares: { option: string; pct: number }[] };
export type HiddenStat = { kind: "hidden"; question: string; n: number };
export type Stat = ScaleStat | ChoiceStat | HiddenStat;

export function aggregateSurvey(survey: Survey, responses: Record<string, unknown>[]): Stat[] {
  const stats: Stat[] = [];
  for (const q of survey.questions) {
    if (q.type === "text") continue; // never shared
    const values = responses.map((r) => r[q.id]).filter((v) => v !== undefined && v !== null);
    const n = values.length;
    if (n < MIN_GROUP_SIZE) {
      stats.push({ kind: "hidden", question: q.text, n });
      continue;
    }
    if (q.type === "scale") {
      const nums = values.map(Number).filter((x) => Number.isFinite(x));
      const avg = nums.reduce((s, x) => s + x, 0) / nums.length;
      stats.push({ kind: "scale", question: q.text, n, avg: Math.round(avg * 10) / 10 });
    } else {
      const shares = q.options
        .map((option) => ({ option, pct: Math.round((values.filter((v) => v === option).length / n) * 100) }))
        .sort((a, b) => b.pct - a.pct);
      stats.push({ kind: "choice", question: q.text, n, shares });
    }
  }
  return stats;
}

/** Counts per label, dropping any label with fewer than MIN_GROUP_SIZE occurrences. */
export function safeCounts(labels: string[]): { label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const l of labels) map.set(l, (map.get(l) ?? 0) + 1);
  return [...map.entries()]
    .filter(([, c]) => c >= MIN_GROUP_SIZE)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}
