import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { QUESTIONNAIRES } from "@/lib/questionnaires";
import { getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import type { TKey } from "@/i18n/dictionaries";
import { Notice, StatusIcon } from "@/components/ui";
import { contentLockedUntil, QUESTIONNAIRE_LIMIT, questionnairesThisMonth } from "../content-lock";

const STATUS_STYLE: Record<string, { cls: string; icon: "clock" | "check" | "x" }> = {
  PENDING: { cls: "bg-warning", icon: "clock" },
  APPROVED: { cls: "bg-success", icon: "check" },
  REJECTED: { cls: "bg-error", icon: "x" },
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
    <div className="space-y-12">
      <header className="appear space-y-2">
        <h1 className="h1">{t("insider.q.title")}</h1>
        <p className="text-muted">{t("insider.q.subtitle")}</p>
        <p className="text-sm font-medium">{t("insider.q.limit", { used, max: QUESTIONNAIRE_LIMIT })}</p>
      </header>
      {lockedUntil && <Notice tone="danger">{t("insider.q.locked", { date: formatDate(lockedUntil, lang) })}</Notice>}
      {!lockedUntil && limitReached && <Notice tone="warn">{t("insider.q.limitReached")}</Notice>}

      <div className="appear grid gap-4 md:grid-cols-3">
        {QUESTIONNAIRES.map((q) => {
          const mine = responses.find((r) => r.questionnaireId === q.id && r.city === user.city);
          const canFill = !mine && !limitReached && !lockedUntil;
          return (
            <div key={q.id} className="card flex flex-col gap-3">
              <div className="flex items-center justify-end">
                <span className="chip">{t("insider.q.points", { n: q.points })}</span>
              </div>
              <h2 className="h3">{q.title[lang]}</h2>
              <p className="flex-1 text-sm text-muted">{q.description[lang]}</p>
              {mine ? (
                <div className="space-y-1">
                  <span className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-xs leading-4 font-semibold text-white ${STATUS_STYLE[mine.status]?.cls ?? "bg-warning"}`}>
                    <StatusIcon name={STATUS_STYLE[mine.status]?.icon ?? "clock"} size={13} />
                    {t(`insider.q.status.${mine.status}` as TKey)}
                  </span>
                  {mine.status === "REJECTED" && mine.rejectReason && (
                    <p className="text-xs text-ink">
                      {t("insider.q.reasonLabel")}: {mine.rejectReason}
                    </p>
                  )}
                </div>
              ) : canFill ? (
                <Link href={`/insider/questionnaires/${q.id}`} className="btn-secondary">{t("insider.q.fill")}</Link>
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
