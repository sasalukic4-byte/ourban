import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "./actions/auth";
import { isPremium } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Lokalac: upoznaj grad očima lokalca",
  description: "Povezujemo turiste sa proverenim lokalcima koji im odgovaraju po interesovanjima.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  const links =
    user?.role === "LOCAL"
      ? [
          { href: "/host", label: "Moj panel" },
          { href: "/requests", label: "Zahtevi" },
          { href: "/rewards", label: `Bodovi (${user.points})` },
          { href: "/surveys", label: "Ankete" },
          { href: "/tips", label: "Lokalni tipovi" },
        ]
      : user
        ? [
            { href: "/explore", label: "Istraži" },
            { href: "/requests", label: "Moje ture" },
            { href: "/tips", label: "Lokalni tipovi" },
            { href: "/premium", label: isPremium(user) ? "⭐ Premium" : "Premium" },
          ]
        : [];

  return (
    <html lang="sr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-10 border-b border-line bg-cream/90 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
            <Link href={user ? (user.role === "LOCAL" ? "/host" : "/explore") : "/"} className="text-lg font-bold">
              <span className="text-brand">●</span> Lokalac
            </Link>
            <div className="flex flex-1 items-center gap-1 overflow-x-auto text-sm">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-full px-3 py-1.5 text-muted hover:bg-white hover:text-ink">
                  {l.label}
                </Link>
              ))}
            </div>
            {user ? (
              <div className="flex items-center gap-2">
                <Link href="/profile" className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm border border-line">
                  <span>{user.avatar}</span>
                  <span className="hidden sm:inline">{user.name}</span>
                </Link>
                <form action={logout}>
                  <button className="text-sm text-muted hover:text-ink cursor-pointer">Odjava</button>
                </form>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link href="/login" className="btn-ghost py-1.5!">Prijava</Link>
                <Link href="/register" className="btn-primary py-1.5! hidden sm:inline-flex">Registracija</Link>
              </div>
            )}
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-line py-6 text-center text-xs text-muted">
          Lokalac · BizKod 9.1 prototip · Plaćanje i verifikacija identiteta su simulirani ·{" "}
          <Link href="/partners" className="underline">Za partnere</Link>
        </footer>
      </body>
    </html>
  );
}
