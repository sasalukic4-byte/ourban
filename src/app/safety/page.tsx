import { getT } from "@/i18n/server";
import { FormError } from "@/components/form-message";

const RULES = ["levels", "contact", "place", "safeMeet", "reviews", "report", "reliability"] as const;
const VERIFY = ["a", "b", "doc", "keep", "label", "again", "age"] as const;
const TRUST = ["founding", "vouch", "safeSpots", "filter"] as const;
const WANDERER = ["id", "message", "sees", "newOnes"] as const;
const CONDUCT = ["respect", "public", "noPressure", "noMoney", "noGuiding", "honest"] as const;
const INCIDENT = ["s1", "s2", "s3", "s4", "s5"] as const;
const PRIVACY = ["min", "kyc", "partners", "ai", "law"] as const;

/** Public page: all trust and safety rules (concept doc, "Sistem poverenja"). */
export default async function SafetyPage() {
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-3xl space-y-12">
      <header className="appear space-y-2">
        <h1 className="h1">{t("safety.title")}</h1>
        <p className="text-muted">{t("safety.subtitle")}</p>
      </header>

      <ol className="appear grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {RULES.map((r, i) => (
          <li key={r} className="flex gap-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-pill bg-brand font-bold text-on-brand">{i + 1}</span>
            <div>
              <h2 className="h3">{t(`safety.rules.${r}.t`)}</h2>
              <p className="text-sm text-muted">{t(`safety.rules.${r}.d`)}</p>
            </div>
          </li>
        ))}
      </ol>

      <section id="verify" className="appear space-y-3 border-t border-line pt-8">
        <h2 className="h2">{t("safety.verifyTitle")}</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {VERIFY.map((k) => (
            <li key={k}>{t(`safety.verify.${k}`)}</li>
          ))}
        </ul>
      </section>

      <section className="appear space-y-3 border-t border-line pt-8">
        <h2 className="h2">{t("safety.trustTitle")}</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {TRUST.map((k) => (
            <li key={k}>{t(`safety.trust.${k}`)}</li>
          ))}
        </ul>
      </section>

      <section className="appear space-y-3 border-t border-line pt-8">
        <h2 className="h2">{t("safety.wandererTitle")}</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {WANDERER.map((k) => (
            <li key={k}>{t(`safety.wanderer.${k}`)}</li>
          ))}
        </ul>
      </section>

      <section className="appear space-y-3 border-t border-line pt-8">
        <h2 className="h2">{t("safety.guaranteeTitle")}</h2>
        <p className="text-sm">{t("safety.guarantee")}</p>
      </section>

      <section id="conduct" className="appear space-y-3 border-t border-line pt-8">
        <h2 className="h2">{t("safety.conductTitle")}</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {CONDUCT.map((k) => (
            <li key={k}>{t(`safety.conduct.${k}`)}</li>
          ))}
        </ul>
        <FormError className="font-semibold">{t("safety.conductBreach")}</FormError>
      </section>

      <section id="incident" className="appear space-y-3 border-t border-line pt-8">
        <h2 className="h2">{t("safety.incidentTitle")}</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {INCIDENT.map((k) => (
            <li key={k}>{t(`safety.incident.${k}`)}</li>
          ))}
        </ol>
      </section>

      <section id="privacy" className="appear space-y-3 border-t border-line pt-8">
        <h2 className="h2">{t("safety.privacyTitle")}</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {PRIVACY.map((k) => (
            <li key={k}>{t(`safety.privacy.${k}`)}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
