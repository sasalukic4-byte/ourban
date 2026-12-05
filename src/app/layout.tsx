import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { logout } from "./actions/auth";
import { setLanguage } from "./actions/profile";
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

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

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
  const { t, lang } = await getT();
  const links = user ? (NAV[user.role] ?? []) : [];

  return (
    <html lang={lang} className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <I18nProvider lang={lang}>
          <header className="sticky top-0 z-20 border-b border-line bg-cream/90 backdrop-blur">
            <nav className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
              <Link href={user ? homeFor(user.role) : "/"} className="text-lg font-bold whitespace-nowrap">
                <span className="text-brand">●</span> {NAMES[lang].app}
              </Link>
              <div className="flex flex-1 items-center gap-1 overflow-x-auto text-sm">
                {links.map((l) => (
                  <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-full px-3 py-1.5 text-muted hover:bg-white hover:text-ink">
                    {t(l.key)}
                  </Link>
                ))}
                {user?.role === "EXPLORER" && (
                  <Link href="/pass" className="whitespace-nowrap rounded-full px-3 py-1.5 font-semibold text-brand hover:bg-white">
                    {hasPass(user) ? "⭐ " : ""}
                    {t("common.nav.pass")}
                  </Link>
                )}
              </div>
              <form action={setLanguage}>
                <input type="hidden" name="lang" value={lang === "sr" ? "en" : "sr"} />
                <button className="cursor-pointer rounded-full border border-line bg-white px-2.5 py-1 text-xs font-semibold" title={t("common.langSwitch")}>
                  {lang === "sr" ? "EN" : "SR"}
                </button>
              </form>
              {user ? (
                <div className="flex items-center gap-2">
                  <Link href="/profile" className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-sm">
                    <span>{user.avatar}</span>
                    <span className="hidden sm:inline">{user.name}</span>
                  </Link>
                  <form action={logout}>
                    <button className="cursor-pointer text-sm text-muted hover:text-ink">{t("common.nav.logout")}</button>
                  </form>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link href="/login" className="btn-ghost py-1.5!">{t("common.nav.login")}</Link>
                  <Link href="/register" className="btn-primary hidden py-1.5! sm:inline-flex">{t("common.nav.register")}</Link>
                </div>
              )}
            </nav>
          </header>
          {user && isSuspended(user) && (
            <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-center text-sm text-red-900">{t("common.suspended")}</div>
          )}
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
          {user && user.role !== "ADMIN" && (
            <Link
              href="/assistant"
              className="fixed right-4 bottom-4 z-20 flex items-center gap-2 rounded-full bg-ink px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-brand"
            >
              💬 {t("common.nav.assistant")}
            </Link>
          )}
          <footer className="border-t border-line py-6 text-center text-xs text-muted">
            {t("common.footer")} · <Link href="/safety" className="underline">{t("common.nav.safety")}</Link> ·{" "}
            <Link href="/partners" className="underline">{t("common.nav.partners")}</Link>
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}
