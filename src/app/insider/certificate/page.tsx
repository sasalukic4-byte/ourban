import { requireUser } from "@/lib/auth";
import { parseLanguages } from "@/lib/matching";
import { getT } from "@/i18n/server";
import { formatDate } from "@/i18n/format";
import { NAMES } from "@/i18n/names";
import type { TKey } from "@/i18n/dictionaries";
import { BadgeChips } from "@/components/ui";
import { certCode, certFacts, certUrl, qrSvg } from "@/app/cert/cert-data";
import { PrintButton } from "./print-button";

/**
 * Printable engagement certificate ("potvrda o angažovanju"). The QR code (generated locally as SVG)
 * links to the public check page /cert/[code], where an employer or university can verify it.
 */
export default async function CertificatePage() {
  const user = await requireUser("INSIDER");
  const { t, lang } = await getT();
  const code = certCode(user.id);
  const [facts, url] = await Promise.all([certFacts(user), certUrl(code)]);
  const svg = await qrSvg(url);

  return (
    <div className="appear mx-auto max-w-2xl space-y-6">
      <div className="flex justify-end">
        <PrintButton />
      </div>
      <article className="space-y-8 rounded-lg bg-raised p-8 sm:p-10">
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold"><span className="text-brand">●</span> {NAMES[lang].app}</span>
          <span className="text-xs text-muted">{t("insider.cert.since")}: {formatDate(new Date(user.createdAt), lang)}</span>
        </div>
        <h1 className="h1 text-center">{t("insider.cert.title")}</h1>
        <p className="text-center">{t("insider.cert.intro", { name: user.name, city: user.city })}</p>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-6 text-center">
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{t("insider.cert.hosted")}</dt>
            <dd className="font-display text-3xl font-bold tabular">{facts.explorers}</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{t("insider.cert.hours")}</dt>
            <dd className="font-display text-3xl font-bold tabular">{facts.hours}</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{t("insider.cert.languages")}</dt>
            <dd className="font-display text-xl leading-9 font-bold">{parseLanguages(user.languages).map((l) => t(`common.lang.${l}` as TKey)).join(", ")}</dd>
          </div>
          <div className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{t("insider.cert.rating")}</dt>
            <dd className="font-display text-3xl font-bold tabular">{facts.rating === null ? "–" : facts.rating.toFixed(1)}</dd>
          </div>
        </dl>
        {facts.badges.length > 0 && (
          <div className="space-y-1 text-center">
            <div className="text-xs text-muted">{t("insider.cert.badges")}</div>
            <div className="flex justify-center"><BadgeChips badges={facts.badges} /></div>
          </div>
        )}
        <div className="flex flex-col items-center gap-4 border-t border-line pt-4 text-center text-sm sm:flex-row sm:text-left">
          <div
            role="img"
            aria-label={t("insider.cert.qrAlt")}
            className="h-28 w-28 shrink-0 [&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
          <div>
            <div>
              {t("insider.cert.verifyId")}: <code className="font-mono font-bold">{code}</code>
            </div>
            <p className="mt-1 text-xs text-muted">{t("insider.cert.verifyHint", { url })}</p>
            <p className="mt-2 text-xs text-muted">{t("insider.cert.note")}</p>
          </div>
        </div>
      </article>
    </div>
  );
}
