import { PickerOpener } from "@/components/picker-opener";
import { MobileNav } from "@/components/mobile-nav";
import { PhonePreview } from "@/components/phone-preview";
import { isDual, MEET_ROLES } from "@/lib/roles";
import { db } from "@/lib/db";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { cookies } from "next/headers";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { logout } from "./actions/auth";
import { setLanguage, setTheme, setView, switchMode } from "./actions/profile";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/avatar";
import { hasPass } from "@/lib/pass";
import { isSuspended } from "@/lib/rules";
import { getT } from "@/i18n/server";
import { I18nProvider } from "@/i18n/client";
import { NAMES } from "@/i18n/names";
import type { TKey } from "@/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t } = await getT();
  return { title: `${NAMES[lang].app}: ${t("landing.tagline")}`, description: t("landing.subtitle") };
}

// Brand fonts (both cover č, ć, š, ž, đ). Headings: Space Grotesk, everything else: Plus Jakarta Sans.
const grotesk = Space_Grotesk({ subsets: ["latin", "latin-ext"], weight: ["600", "700"], variable: "--font-grotesk", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], variable: "--font-jakarta", display: "swap" });

/** "Desktop view" chosen on a phone (cookie): ask for a desktop-wide viewport, the phone zooms out to fit. */
export async function generateViewport(): Promise<Viewport> {
  const desktop = (await cookies()).get("view")?.value === "desktop";
  return desktop ? { width: 1280 } : { width: "device-width", initialScale: 1 };
}

const NAV: Record<string, { href: string; key: TKey }[]> = {
  EXPLORER: [
    { href: "/explore", key: "common.nav.explore" },
    { href: "/go-local", key: "common.nav.goLocal" },
    { href: "/guided", key: "common.nav.guided" },
    { href: "/meetups", key: "common.nav.meetups" },
    { href: "/spots", key: "common.nav.spots" },
  ],
  INSIDER: [
    { href: "/insider", key: "common.nav.insiderHome" },
    { href: "/meetups", key: "common.nav.meetups" },
    { href: "/insider/points", key: "common.nav.points" },
    { href: "/insider/questionnaires", key: "common.nav.questionnaires" },
    { href: "/spots", key: "common.nav.spots" },
    { href: "/leaderboard", key: "common.nav.leaderboard" },
  ],
  PRO_GUIDE: [
    { href: "/pro", key: "common.nav.proHome" },
    { href: "/pro/bookings", key: "common.nav.proBookings" },
  ],
  ADMIN: [
    { href: "/admin", key: "common.nav.admin" },
    { href: "/partners", key: "common.nav.partners" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  // Dual accounts in Wanderer mode still hear about new requests to their Ourbanite side
  const waitingAsInsider =
    user && isDual(user) && user.role === "EXPLORER" ? await db.meetup.count({ where: { insiderId: user.id, status: "PENDING" } }) : 0;
  const { t, lang } = await getT();
  const links = user ? (NAV[user.role] ?? []) : [];
  const jar = await cookies();
  const theme = jar.get("theme")?.value === "dark" ? "dark" : "light";
  const forcedDesktop = jar.get("view")?.value === "desktop";

  return (
    <html lang={lang} data-theme={theme} className={`h-full antialiased ${grotesk.variable} ${jakarta.variable}`}>
      <body className="flex min-h-full flex-col">
        <div className="scroll-progress" aria-hidden />
        <PickerOpener />
        <I18nProvider lang={lang}>
          <header className="header-lift sticky top-0 z-20 bg-surface" style={{ viewTransitionName: "site-header" }}>
            <nav className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
              <Link href={user ? homeFor(user.role) : "/"} className="shrink-0 py-2" aria-label={NAMES[lang].app}>
                <Logo width={96} title={NAMES[lang].app} />
              </Link>
              <div className="hidden flex-1 items-center gap-1 overflow-x-auto text-sm md:flex">
                {links.map((l) => (
                  <Link key={l.href} href={l.href} className="flex min-h-11 items-center whitespace-nowrap rounded-pill px-3 text-muted hover:bg-raised hover:text-ink">
                    {t(l.key)}
                  </Link>
                ))}
                {user?.role === "EXPLORER" && (
                  <Link href="/pass" className="flex min-h-11 items-center whitespace-nowrap rounded-pill px-3 font-semibold text-brand hover:bg-raised">
                    {hasPass(user) ? "★ " : ""}
                    {t("common.nav.pass")}
                  </Link>
                )}
              </div>
              <span className="flex-1 md:hidden" aria-hidden />
              <form action={setLanguage} className={user ? "hidden md:block" : ""}>
                <input type="hidden" name="lang" value={lang === "sr" ? "en" : "sr"} />
                <button className="flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-pill border border-line bg-raised px-2.5 text-xs font-semibold" title={t("common.langSwitch")}>
                  {lang === "sr" ? "EN" : "SR"}
                </button>
              </form>
              <PhonePreview label={t("common.view.phone")} closeLabel={t("common.close")} />
              {forcedDesktop && (
                <form action={setView}>
                  <input type="hidden" name="view" value="auto" />
                  <button className="btn-accent h-11! whitespace-nowrap">{t("common.view.backToPhone")}</button>
                </form>
              )}
              <form action={setTheme} className={user ? "hidden md:block" : ""}>
                <input type="hidden" name="theme" value={theme === "dark" ? "light" : "dark"} />
                <button
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-pill border border-line bg-raised text-ink"
                  title={t(theme === "dark" ? "common.themeLight" : "common.themeDark")}
                  aria-label={t(theme === "dark" ? "common.themeLight" : "common.themeDark")}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                    {theme === "dark" ? (
                      <>
                        <circle cx="12" cy="12" r="4" />
                        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                      </>
                    ) : (
                      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                    )}
                  </svg>
                </button>
              </form>
              {user ? (
                <div className="flex items-center gap-2">
                  <Link href="/profile" className="flex min-h-11 items-center gap-1.5 rounded-pill border border-line bg-raised px-3 text-sm">
                    <Avatar src={user.avatar} name={user.name} size={28} />
                    <span className="hidden sm:inline">{user.name}</span>
                  </Link>
                  <form action={logout} className="hidden md:block">
                    <button className="min-h-11 cursor-pointer px-1 text-sm text-muted hover:text-ink">{t("common.nav.logout")}</button>
                  </form>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link href="/login" className="btn-ghost h-11!">{t("common.nav.login")}</Link>
                  <Link href="/register" className="btn-secondary hidden h-11! sm:inline-flex">{t("common.nav.register")}</Link>
                </div>
              )}
            </nav>
            {user && isDual(user) && (
              /* Dual accounts: one tap between Wanderer and Ourbanite mode. */
              <div className="mx-auto flex max-w-5xl items-center justify-end gap-2 px-4 pb-2 text-xs">
                <span className="text-muted">{t("common.mode")}</span>
                <div className="flex rounded-pill bg-raised p-0.5">
                  {MEET_ROLES.map((r) =>
                    r === user.role ? (
                      <span key={r} className="flex min-h-8 items-center rounded-pill bg-brand px-3 font-semibold text-on-brand" aria-current="true">
                        {t(`common.roles.${r}`)}
                      </span>
                    ) : (
                      <form key={r} action={switchMode}>
                        <input type="hidden" name="to" value={r} />
                        <button className="flex min-h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3 font-semibold text-muted hover:text-ink">
                          {t(`common.roles.${r}`)}
                          {r === "INSIDER" && waitingAsInsider > 0 && (
                            <span className="tabular flex h-5 min-w-5 items-center justify-center rounded-pill bg-coral px-1 text-on-brand" title={t("common.waitingRequests", { n: waitingAsInsider })}>
                              {waitingAsInsider}
                            </span>
                          )}
                        </button>
                      </form>
                    ),
                  )}
                </div>
              </div>
            )}
          </header>
          {user && isSuspended(user) && (
            <div role="alert" className="bg-error px-4 py-2 text-center text-sm font-semibold text-white">✕ {t("common.suspended")}</div>
          )}
          <main className={`mx-auto w-full max-w-5xl flex-1 px-4 pt-6 md:py-10 ${user ? "pb-28" : "pb-10"}`}>
            {/* Every navigation is a transition: the page content crossfades and rises (see globals.css). */}
            <ViewTransition default="page">{children}</ViewTransition>
          </main>
          {user && user.role !== "ADMIN" && (
            <Link
              href="/assistant"
              className="fixed right-4 bottom-4 z-20 hidden items-center gap-2 min-h-11 md:flex rounded-pill bg-ink px-4 text-sm font-semibold text-surface hover:opacity-90"
            >
              {t("common.nav.assistant")}
            </Link>
          )}
          <footer className={`px-4 py-8 text-center text-xs text-muted ${user ? "pb-24 md:pb-8" : ""}`}>
            {t("common.footer")} · <Link href="/safety" className="underline">{t("common.nav.safety")}</Link> ·{" "}
            <Link href="/partners" className="underline">{t("common.nav.partners")}</Link>
          </footer>
          {user && (
            <MobileNav
              links={[
                ...links.map((l) => ({ href: l.href, label: t(l.key) })),
                ...(user.role === "EXPLORER" ? [{ href: "/pass", label: `${hasPass(user) ? "★ " : ""}${t("common.nav.pass")}` }] : []),
              ]}
              extraLinks={[
                { href: "/profile", label: t("common.nav.profile") },
                ...(user.role !== "ADMIN" ? [{ href: "/assistant", label: t("common.nav.assistant") }] : []),
                { href: "/safety", label: t("common.nav.safety") },
              ]}
              moreLabel={t("common.nav.more")}
              closeLabel={t("common.close")}
            >
              <div className="flex flex-wrap items-center gap-2">
                <form action={setLanguage}>
                  <input type="hidden" name="lang" value={lang === "sr" ? "en" : "sr"} />
                  <button className="btn-secondary h-11!">{lang === "sr" ? "English" : "Srpski"}</button>
                </form>
                <form action={setTheme}>
                  <input type="hidden" name="theme" value={theme === "dark" ? "light" : "dark"} />
                  <button className="btn-secondary h-11!">{t(theme === "dark" ? "common.themeLight" : "common.themeDark")}</button>
                </form>
                <form action={setView}>
                  <input type="hidden" name="view" value="desktop" />
                  <button className="btn-secondary h-11!">{t("common.view.desktop")}</button>
                </form>
                <form action={logout} className="ml-auto">
                  <button className="btn-ghost h-11!">{t("common.nav.logout")}</button>
                </form>
              </div>
            </MobileNav>
          )}
        </I18nProvider>
      </body>
    </html>
  );
}
