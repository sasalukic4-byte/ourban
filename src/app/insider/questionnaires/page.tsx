import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { QUESTIONNAIRES } from "@/lib/questionnaires";
import { getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import type { TKey } from "@/i18n/dictionaries";
import { Notice } from "@/components/ui";
import { contentLockedUntil, QUESTIONNAIRE_LIMIT, questionnairesThisMonth } from "../content-lock";

const STATUS_CLS: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};

export default async function QuestionnairesPage() {
  const user = await requireUser("INSIDER");
  const { t, lang } = await getT();
  const [responses, used, lockedUntil] = await Promise.all([
    db.questionnaireResponse.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    questionnairesThisMonth(user.id),
    contentLockedUntil(user.id),
  ]);
  const limitReached = used >= QUESTIONNAIRE_LIMIT;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">{t("insider.q.title")}</h1>
        <p className="text-muted">{t("insider.q.subtitle")}</p>
        <p className="mt-1 text-sm font-medium">{t("insider.q.limit", { used, max: QUESTIONNAIRE_LIMIT })}</p>
      </div>
      {lockedUntil && <Notice tone="danger">{t("insider.q.locked", { date: formatDate(lockedUntil, lang) })}</Notice>}
      {!lockedUntil && limitReached && <Notice tone="warn">{t("insider.q.limitReached")}</Notice>}

      <div className="grid gap-4 md:grid-cols-3">
        {QUESTIONNAIRES.map((q) => {
          const mine = responses.find((r) => r.questionnaireId === q.id && r.city === user.city);
          const canFill = !mine && !limitReached && !lockedUntil;
          return (
            <div key={q.id} className="card flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-3xl">{q.emoji}</span>
                <span className="chip">{t("insider.q.points", { n: q.points })}</span>
              </div>
              <h2 className="font-semibold">{q.title[lang]}</h2>
              <p className="flex-1 text-sm text-muted">{q.description[lang]}</p>
              {mine ? (
                <div className="space-y-1">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLS[mine.status] ?? ""}`}>
                    {t(`insider.q.status.${mine.status}` as TKey)}
                  </span>
                  {mine.status === "REJECTED" && mine.rejectReason && (
                    <p className="text-xs text-red-800">
                      {t("insider.q.reasonLabel")}: {mine.rejectReason}
                    </p>
                  )}
                </div>
              ) : canFill ? (
                <Link href={`/insider/questionnaires/${q.id}`} className="btn-primary">{t("insider.q.fill")}</Link>
              ) : (
                <button className="btn-ghost" disabled>{t("insider.q.fill")}</button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
