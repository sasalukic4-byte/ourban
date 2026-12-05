import { parseLanguages } from "@/lib/matching";
import { getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import { NAMES } from "@/i18n/names";
import type { TKey } from "@/i18n/dictionaries";
import { Avatar } from "@/components/avatar";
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
      <div className="appear mx-auto max-w-xl space-y-4">
        <h1 className="h1">{t("insider.cert.publicTitle")}</h1>
        <Notice tone="danger">{t("insider.cert.notFound", { code: code.toUpperCase() })}</Notice>
      </div>
    );
  }

  const facts = await certFacts(user);
  return (
    <div className="mx-auto max-w-xl space-y-10">
      <header className="appear space-y-3">
        <h1 className="h1">{t("insider.cert.publicTitle")}</h1>
        <Notice tone="ok">
          <span className="font-semibold">{t("insider.cert.valid", { code: code.toUpperCase() })}</span>
        </Notice>
      </header>
      <article className="appear space-y-8">
        <div className="flex items-center gap-4">
          <Avatar src={user.avatar} name={user.name} size={96} />
          <div>
            <h2 className="h2">{user.name}</h2>
            <p className="text-sm text-muted">
              {t("insider.cert.since")}: {formatDate(new Date(user.createdAt), lang)}
            </p>
          </div>
        </div>
        <p>{t("insider.cert.intro", { name: user.name, city: user.city })}</p>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-6">
          <div>
            <dd className="font-display text-3xl font-bold tabular">{facts.explorers}</dd>
            <dt className="text-sm text-muted">{t("insider.cert.hosted")}</dt>
          </div>
          <div>
            <dd className="font-display text-3xl font-bold tabular">{facts.hours}</dd>
            <dt className="text-sm text-muted">{t("insider.cert.hours")}</dt>
          </div>
          <div>
            <dd className="font-display text-3xl font-bold tabular">{facts.rating === null ? "–" : facts.rating.toFixed(1)}</dd>
            <dt className="text-sm text-muted">{t("insider.cert.rating")}</dt>
          </div>
          <div>
            <dd className="pt-2 font-semibold">{parseLanguages(user.languages).map((l) => t(`common.lang.${l}` as TKey)).join(", ")}</dd>
            <dt className="text-sm text-muted">{t("insider.cert.languages")}</dt>
          </div>
        </dl>
        {facts.badges.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm text-muted">{t("insider.cert.badges")}</p>
            <BadgeChips badges={facts.badges} />
          </div>
        )}
        <div className="space-y-1 border-t border-line pt-6 text-xs text-muted">
          <p>
            {t("insider.cert.noContact")} {t("insider.cert.note")}
          </p>
          <p>{NAMES[lang].app}</p>
        </div>
      </article>
    </div>
  );
}
