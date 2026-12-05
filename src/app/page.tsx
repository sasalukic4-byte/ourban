import { Fragment } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, nextStepFor } from "@/lib/auth";
import { getT } from "@/i18n/server";

const DEMO = [
  ["emma@demo.com", "Wanderer · Beograd"],
  ["sara@demo.com", "Wanderer · City Pass · susret u toku"],
  ["marko@demo.rs", "Ourbanite · Founding · Beograd"],
  ["jelena@demo.rs", "Ourbanite · susret u toku"],
  ["nina@demo.rs", "Ourbanite u Novom Sadu + Wanderer u Beogradu"],
  ["beogradske@demo.rs", "Pathmaker"],
  ["bwt@demo.rs", "Pathmaker · Belgrade Walking Tours"],
  ["admin@demo.rs", "Admin"],
];

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect(nextStepFor(user));
  const { t } = await getT();

  return (
    <div className="pb-8">
      {/* Hero: fills the first screen and drifts away as you scroll into the story. */}
      <section className="flex min-h-[calc(100svh-9rem)] flex-col justify-center">
        <div className="drift-out appear max-w-3xl space-y-6">
          <span className="chip">{t("landing.tagline")}</span>
          <h1 className="display md:text-7xl md:leading-[80px]">{t("landing.heroTitle")}</h1>
          <p className="max-w-2xl text-lg text-muted">{t("landing.heroText")}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/register" className="btn-primary">{t("landing.ctaStart")}</Link>
            <Link href="/login" className="btn-secondary">{t("landing.ctaLogin")}</Link>
          </div>
        </div>
        <span className="drift-out mt-16 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase" aria-hidden>
          <span className="block h-8 w-px bg-line" />
          {t("landing.scrollHint")}
        </span>
      </section>

      {/* Statement: the words fill in as you read down. */}
      <section className="py-24 md:py-36">
        <p className="max-w-4xl font-display text-3xl leading-tight font-bold md:text-5xl md:leading-[1.15]">
          {t("landing.statement")
            .split(" ")
            .map((w, i) => (
              <Fragment key={i}>
                <span className="word-fill">{w}</span>{" "}
              </Fragment>
            ))}
        </p>
      </section>

      {/* Two modes slide in from both sides. */}
      <section className="space-y-12 py-16">
        <h2 className="h1 reveal">{t("landing.modesTitle")}</h2>
        <div className="grid gap-12 md:grid-cols-2 md:gap-16">
          <div className="reveal-left space-y-3">
            <span className="block h-1.5 w-16 rounded-pill bg-brand" aria-hidden />
            <h3 className="display pt-3 md:text-5xl">{t("landing.goLocalTitle")}</h3>
            <p className="text-lg text-muted">{t("landing.goLocalText")}</p>
          </div>
          <div className="reveal-right space-y-3">
            <span className="block h-1.5 w-16 rounded-pill bg-coral" aria-hidden />
            <h3 className="display pt-3 md:text-5xl">{t("landing.guidedTitle")}</h3>
            <p className="text-lg text-muted">{t("landing.guidedText")}</p>
          </div>
        </div>
      </section>

      {/* How it works: the title stays pinned while the steps scroll past along a line that draws itself. */}
      <section className="grid gap-10 py-24 md:grid-cols-[1fr_1.4fr] md:gap-16">
        <h2 className="display self-start md:sticky md:top-32">{t("landing.howTitle")}</h2>
        <div className="relative">
          <span className="grow-y absolute top-2 bottom-2 left-[1.15rem] w-0.5 rounded-pill bg-brand md:left-[1.4rem]" aria-hidden />
          <ol className="space-y-16 md:space-y-24">
            {(["step1", "step2", "step3", "step4"] as const).map((k, i) => (
              <li key={k} className="reveal relative flex gap-6 md:gap-8">
                <span className="tabular relative flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-brand font-display font-bold text-on-brand md:h-12 md:w-12 md:text-lg">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="pt-1.5 text-lg md:pt-2.5 md:text-xl">{t(`landing.${k}`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="grid gap-8 border-t border-line py-16 md:grid-cols-[1fr_2fr]">
        <h2 className="h1 reveal">{t("landing.trustTitle")}</h2>
        <div className="space-y-4">
          <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {(["trust1", "trust2", "trust3", "trust4"] as const).map((k) => (
              <li key={k} className="reveal flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-pill bg-brand" aria-hidden />
                {t(`landing.${k}`)}
              </li>
            ))}
          </ul>
          <Link href="/safety" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline">{t("common.nav.safety")} →</Link>
        </div>
      </section>

      <section className="grid gap-12 border-t border-line py-16 md:grid-cols-2">
        <div className="reveal-left space-y-3">
          <h2 className="h2">{t("landing.insiderTitle")}</h2>
          <p className="text-muted">{t("landing.insiderText")}</p>
          <Link href="/register?role=INSIDER" className="btn-ghost">{t("landing.insiderCta")}</Link>
        </div>
        <div className="reveal-right space-y-3">
          <h2 className="h2">{t("landing.proTitle")}</h2>
          <p className="text-muted">{t("landing.proText")}</p>
          <Link href="/register?role=PRO_GUIDE" className="btn-ghost">{t("landing.proCta")}</Link>
        </div>
      </section>

      <section className="reveal space-y-3 border-t border-line pt-12 text-sm">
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
