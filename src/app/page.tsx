import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, nextStepFor } from "@/lib/auth";
import { getT } from "@/i18n/server";

const DEMO = [
  ["emma@demo.com", "Wanderer · Beograd"],
  ["sara@demo.com", "Wanderer · City Pass · susret u toku"],
  ["marko@demo.rs", "Ourbanite · Founding · Beograd"],
  ["jelena@demo.rs", "Ourbanite · susret u toku"],
  ["beogradske@demo.rs", "Pathmaker"],
  ["bwt@demo.rs", "Pathmaker · Belgrade Walking Tours"],
  ["admin@demo.rs", "Admin"],
];

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect(nextStepFor(user));
  const { t } = await getT();

  return (
    <div className="space-y-24 pb-8">
      {/* Hero: one headline, one line of text, one primary and one secondary action. */}
      <section className="appear max-w-3xl space-y-6 pt-10 md:pt-16">
        <span className="chip">{t("landing.tagline")}</span>
        <h1 className="display md:text-6xl md:leading-[68px]">{t("landing.heroTitle")}</h1>
        <p className="max-w-2xl text-lg text-muted">{t("landing.heroText")}</p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/register" className="btn-primary">{t("landing.ctaStart")}</Link>
          <Link href="/login" className="btn-secondary">{t("landing.ctaLogin")}</Link>
        </div>
      </section>

      <section className="appear grid gap-10 md:grid-cols-2">
        <div className="space-y-2">
          <span className="block h-1 w-12 rounded-pill bg-brand" aria-hidden />
          <h2 className="h2 pt-3">{t("landing.goLocalTitle")}</h2>
          <p className="text-muted">{t("landing.goLocalText")}</p>
        </div>
        <div className="space-y-2">
          <span className="block h-1 w-12 rounded-pill bg-coral" aria-hidden />
          <h2 className="h2 pt-3">{t("landing.guidedTitle")}</h2>
          <p className="text-muted">{t("landing.guidedText")}</p>
        </div>
      </section>

      <section className="appear space-y-8">
        <h2 className="h1">{t("landing.howTitle")}</h2>
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {(["step1", "step2", "step3", "step4"] as const).map((k, i) => (
            <li key={k} className="space-y-2">
              <span className="tabular block font-display text-4xl font-bold text-brand">{String(i + 1).padStart(2, "0")}</span>
              <p className="text-sm">{t(`landing.${k}`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="appear grid gap-8 border-t border-line pt-12 md:grid-cols-[1fr_2fr]">
        <h2 className="h1">{t("landing.trustTitle")}</h2>
        <div className="space-y-4">
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {(["trust1", "trust2", "trust3", "trust4"] as const).map((k) => (
              <li key={k} className="flex gap-3 text-sm">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-pill bg-brand" aria-hidden />
                {t(`landing.${k}`)}
              </li>
            ))}
          </ul>
          <Link href="/safety" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline">{t("common.nav.safety")} →</Link>
        </div>
      </section>

      <section className="appear grid gap-12 border-t border-line pt-12 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="h2">{t("landing.insiderTitle")}</h2>
          <p className="text-muted">{t("landing.insiderText")}</p>
          <Link href="/register?role=INSIDER" className="btn-ghost">{t("landing.insiderCta")}</Link>
        </div>
        <div className="space-y-3">
          <h2 className="h2">{t("landing.proTitle")}</h2>
          <p className="text-muted">{t("landing.proText")}</p>
          <Link href="/register?role=PRO_GUIDE" className="btn-ghost">{t("landing.proCta")}</Link>
        </div>
      </section>

      <section className="appear space-y-3 border-t border-line pt-12 text-sm">
        <h2 className="h3">{t("landing.demoTitle")}</h2>
        <ul className="max-w-2xl divide-y divide-line">
          {DEMO.map(([email, label]) => (
            <li key={email} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
              <code className="font-mono">{email}</code>
              <span className="text-muted">{label}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
