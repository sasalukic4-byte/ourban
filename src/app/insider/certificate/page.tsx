import { createHash } from "node:crypto";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { statsForOne } from "@/lib/queries";
import { parseLanguages } from "@/lib/matching";
import { getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import { NAMES } from "@/i18n/names";
import type { TKey } from "@/i18n/dictionaries";
import { BadgeChips } from "@/components/ui";
import { PrintButton } from "./print-button";

/** Printable engagement certificate. Verification id = short hash of the user id (QR + public check page in production). */
export default async function CertificatePage() {
  const user = await requireUser("INSIDER");
  const { t, lang } = await getT();
  const [held, stats] = await Promise.all([
    db.meetup.findMany({ where: { insiderId: user.id, status: "COMPLETED" }, select: { explorerId: true, startsAt: true, endsAt: true } }),
    statsForOne(user.id, user.city),
  ]);
  const explorers = new Set(held.map((m) => m.explorerId)).size;
  const hours = Math.round(held.reduce((s, m) => s + (m.startsAt && m.endsAt ? (m.endsAt.getTime() - m.startsAt.getTime()) / 3600_000 : 0), 0));
  const verifyId = createHash("sha256").update(`cert:${user.id}`).digest("hex").slice(0, 12).toUpperCase();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex justify-end">
        <PrintButton />
      </div>
      <article className="card space-y-5 border-2 p-8">
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold"><span className="text-brand">●</span> {NAMES[lang].app}</span>
          <span className="text-xs text-muted">{formatDate(new Date(user.createdAt), lang)}</span>
        </div>
        <h1 className="h1 text-center">{t("insider.cert.title")}</h1>
        <p className="text-center">{t("insider.cert.intro", { name: user.name, city: user.city })}</p>
        <dl className="grid grid-cols-2 gap-4 text-center">
          <div className="rounded-xl bg-cream p-3">
            <dt className="text-xs text-muted">{t("insider.cert.hosted")}</dt>
            <dd className="text-3xl font-bold">{explorers}</dd>
          </div>
          <div className="rounded-xl bg-cream p-3">
            <dt className="text-xs text-muted">{t("insider.cert.hours")}</dt>
            <dd className="text-3xl font-bold">{hours}</dd>
          </div>
          <div className="rounded-xl bg-cream p-3">
            <dt className="text-xs text-muted">{t("insider.cert.languages")}</dt>
            <dd className="font-semibold">{parseLanguages(user.languages).map((l) => t(`common.lang.${l}` as TKey)).join(", ")}</dd>
          </div>
          <div className="rounded-xl bg-cream p-3">
            <dt className="text-xs text-muted">{t("insider.cert.rating")}</dt>
            <dd className="text-3xl font-bold">{stats.reviewCount ? stats.avgRating.toFixed(1) : "–"}</dd>
          </div>
        </dl>
        {stats.badges.length > 0 && (
          <div className="space-y-1 text-center">
            <div className="text-xs text-muted">{t("insider.cert.badges")}</div>
            <div className="flex justify-center"><BadgeChips badges={stats.badges} /></div>
          </div>
        )}
        <div className="border-t border-line pt-4 text-center text-sm">
          <div>
            {t("insider.cert.verifyId")}: <code className="font-mono font-bold">{verifyId}</code>
          </div>
          <p className="mt-1 text-xs text-muted">{t("insider.cert.verifyHint")}</p>
          <p className="mt-2 text-xs text-muted">{t("insider.cert.note")}</p>
        </div>
      </article>
    </div>
  );
}
