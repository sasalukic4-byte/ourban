/**
 * Partner reports: ONLY anonymous aggregates, never rows about a person.
 *
 * Rules enforced here (k-anonymity style, concept doc):
 * - a group with fewer than MIN_GROUP_SIZE (20) users is hidden entirely
 * - free-text answers are never included
 * - only users who gave explicit consent (dataConsent) are counted (caller filters)
 */
import type { Questionnaire } from "./questionnaires";
import type { Lang } from "@/i18n/names";

export const MIN_GROUP_SIZE = 20;

export type ScaleStat = { kind: "scale"; question: string; n: number; avg: number };
export type ChoiceStat = { kind: "choice"; question: string; n: number; shares: { option: string; pct: number }[] };
export type HiddenStat = { kind: "hidden"; question: string; n: number };
export type Stat = ScaleStat | ChoiceStat | HiddenStat;

export function aggregateQuestionnaire(q: Questionnaire, responses: Record<string, unknown>[], lang: Lang, min = MIN_GROUP_SIZE): Stat[] {
  const stats: Stat[] = [];
  for (const question of q.questions) {
    if (question.type === "text") continue; // never shared
    const label = question.text[lang];
    const values = responses.map((r) => r[question.id]).filter((v) => v !== undefined && v !== null);
    const n = values.length;
    if (n < min) {
      stats.push({ kind: "hidden", question: label, n });
      continue;
    }
    if (question.type === "scale") {
      const nums = values.map(Number).filter((x) => Number.isFinite(x));
      const avg = nums.reduce((s, x) => s + x, 0) / nums.length;
      stats.push({ kind: "scale", question: label, n, avg: Math.round(avg * 10) / 10 });
    } else {
      const shares = question.options
        .map((o) => ({ option: o.label[lang], pct: Math.round((values.filter((v) => v === o.id).length / n) * 100) }))
        .sort((a, b) => b.pct - a.pct);
      stats.push({ kind: "choice", question: label, n, shares });
    }
  }
  return stats;
}

/** Counts per label, dropping any label with fewer than `min` occurrences. */
export function safeCounts(labels: string[], min = MIN_GROUP_SIZE): { label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const l of labels) map.set(l, (map.get(l) ?? 0) + 1);
  return [...map.entries()]
    .filter(([, c]) => c >= min)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

/** Average of numeric values, or null if the group is too small to show. */
export function safeAverage(values: number[], min = MIN_GROUP_SIZE): number | null {
  if (values.length < min) return null;
  return Math.round((values.reduce((s, x) => s + x, 0) / values.length) * 10) / 10;
}
