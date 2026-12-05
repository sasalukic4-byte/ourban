import { parseLanguages } from "@/lib/matching";
import { getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import { NAMES } from "@/i18n/names";
import type { TKey } from "@/i18n/dictionaries";
import { BadgeChips, Notice } from "@/components/ui";
import { certFacts, findByCertCode } from "../cert-data";

export const dynamic = "force-dynamic";

/**
 * Public check page behind the certificate's QR code. Anyone (employer, university) can open it
 * without an account. Shows only what the certificate shows: no contact data, no meetup details.
 */
export default async function CertCheckPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { t, lang } = await getT();
  const user = await findByCertCode(code);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl space-y-3">
        <h1 className="h1">{t("insider.cert.publicTitle")}</h1>
        <Notice tone="danger">{t("insider.cert.notFound", { code: code.toUpperCase() })}</Notice>
      </div>
    );
  }

  const facts = await certFacts(user);
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="h1">{t("insider.cert.publicTitle")}</h1>
      <Notice tone="ok">
        <span className="font-semibold">{t("insider.cert.valid", { code: code.toUpperCase() })}</span>
      </Notice>
      <article className="card space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-4xl">{user.avatar}</span>
          <div>
            <div className="text-lg font-bold">{user.name}</div>
            <div className="text-sm text-muted">
              {t("insider.cert.since")}: {formatDate(new Date(user.createdAt), lang)}
            </div>
          </div>
        </div>
        <p>{t("insider.cert.intro", { name: user.name, city: user.city })}</p>
        <dl className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded-md bg-surface p-3">
            <dt className="text-xs text-muted">{t("insider.cert.hosted")}</dt>
            <dd className="text-2xl font-bold tabular">{facts.explorers}</dd>
          </div>
          <div className="rounded-md bg-surface p-3">
            <dt className="text-xs text-muted">{t("insider.cert.hours")}</dt>
            <dd className="text-2xl font-bold tabular">{facts.hours}</dd>
          </div>
          <div className="rounded-md bg-surface p-3">
            <dt className="text-xs text-muted">{t("insider.cert.languages")}</dt>
            <dd className="font-semibold">{parseLanguages(user.languages).map((l) => t(`common.lang.${l}` as TKey)).join(", ")}</dd>
          </div>
          <div className="rounded-md bg-surface p-3">
            <dt className="text-xs text-muted">{t("insider.cert.rating")}</dt>
            <dd className="text-2xl font-bold tabular">{facts.rating === null ? "–" : facts.rating.toFixed(1)}</dd>
          </div>
        </dl>
        {facts.badges.length > 0 && (
          <div className="space-y-1">
            <div className="text-xs text-muted">{t("insider.cert.badges")}</div>
            <BadgeChips badges={facts.badges} />
          </div>
        )}
        <p className="border-t border-line pt-3 text-xs text-muted">
          {t("insider.cert.noContact")} {t("insider.cert.note")}
        </p>
        <p className="text-xs text-muted">{NAMES[lang].app}</p>
      </article>
    </div>
  );
}
