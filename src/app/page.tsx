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
    <div className="space-y-16">
      <section className="grid items-center gap-10 pt-6 md:grid-cols-2">
        <div className="space-y-5">
          <span className="chip">🌊 {t("landing.tagline")}</span>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{t("landing.heroTitle")}</h1>
          <p className="text-lg text-muted">{t("landing.heroText")}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register" className="btn-primary">{t("landing.ctaStart")}</Link>
            <Link href="/login" className="btn-ghost">{t("landing.ctaLogin")}</Link>
          </div>
        </div>
        <div className="grid gap-4">
          <div className="card space-y-2 border-brand/30">
            <div className="text-3xl">🧭</div>
            <h2 className="h2">{t("landing.goLocalTitle")}</h2>
            <p className="text-sm text-muted">{t("landing.goLocalText")}</p>
          </div>
          <div className="card space-y-2">
            <div className="text-3xl">🎫</div>
            <h2 className="h2">{t("landing.guidedTitle")}</h2>
            <p className="text-sm text-muted">{t("landing.guidedText")}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="card space-y-3">
          <h2 className="h2">{t("landing.howTitle")}</h2>
          <ol className="space-y-2 text-sm">
            {(["step1", "step2", "step3", "step4"] as const).map((k, i) => (
              <li key={k} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span>
                {t(`landing.${k}`)}
              </li>
            ))}
          </ol>
        </div>
        <div className="card space-y-3 bg-green-50">
          <h2 className="h2">🛡️ {t("landing.trustTitle")}</h2>
          <ul className="space-y-2 text-sm">
            {(["trust1", "trust2", "trust3", "trust4"] as const).map((k) => (
              <li key={k}>✔ {t(`landing.${k}`)}</li>
            ))}
          </ul>
          <Link href="/safety" className="text-sm underline">{t("common.nav.safety")} →</Link>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="card space-y-3">
          <h2 className="h2">{t("landing.insiderTitle")}</h2>
          <p className="text-sm text-muted">{t("landing.insiderText")}</p>
          <Link href="/register?role=INSIDER" className="btn-ghost">{t("landing.insiderCta")}</Link>
        </div>
        <div className="card space-y-3">
          <h2 className="h2">{t("landing.proTitle")}</h2>
          <p className="text-sm text-muted">{t("landing.proText")}</p>
          <Link href="/register?role=PRO_GUIDE" className="btn-ghost">{t("landing.proCta")}</Link>
        </div>
      </section>

      <section className="card space-y-2 text-sm">
        <h2 className="font-semibold">{t("landing.demoTitle")}</h2>
        <div className="grid gap-1 sm:grid-cols-2">
          {DEMO.map(([email, label]) => (
            <div key={email}>
              <code className="rounded bg-cream px-1.5 py-0.5">{email}</code> <span className="text-muted">{label}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
