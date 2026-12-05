"use client";

/**
 * Phone navigation: a bottom tab bar with the first four sections and "More", which opens a sheet with the
 * remaining sections plus settings (language, theme, logout: passed in as server-rendered forms).
 * Hidden from md up, where the header shows the links inline.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

export type MobileLink = { href: string; label: string; badge?: number };

const ICONS: Record<string, ReactNode> = {
  "/explore": <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z" />,
  "/go-local": (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.2a3 3 0 0 1 0 5.6M17.5 14a5 5 0 0 1 3 5" />
    </>
  ),
  "/guided": <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  "/meetups": (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  "/spots": (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  "/insider": <path d="M4 11l8-6.5 8 6.5V20h-5v-5.5H9V20H4z" />,
  "/insider/points": <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.8z" />,
  "/insider/questionnaires": (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2.5" />
      <path d="M9 9h6M9 13h6M9 17h3" />
    </>
  ),
  "/leaderboard": <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" />,
  "/pro": <path d="M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 1 0-4V4H4zM14 4v12" />,
  "/pro/bookings": (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 14.5l2.5 2.5L16 13" />
    </>
  ),
  "/admin": <path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z" />,
  "/partners": <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  "/pass": <path d="M4 7h16v10H4zM8 7v10M12 10.5h5M12 13.5h3" />,
  "/profile": (
    <>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  "/assistant": <path d="M4 5h16v11H9l-5 4z" />,
  "/safety": <path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6zM9 12l2 2 4-4" />,
  more: <path d="M4 7h16M4 12h16M4 17h16" />,
};

function Icon({ name }: { name: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICONS[name] ?? ICONS.more}
    </svg>
  );
}

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== "/insider" && href !== "/pro" && pathname.startsWith(href + "/"));
}

export function MobileNav({
  links,
  extraLinks,
  moreLabel,
  closeLabel,
  children,
}: {
  links: MobileLink[];
  /** Shown only in the sheet (pass, profile, help, safety) */
  extraLinks: MobileLink[];
  moreLabel: string;
  closeLabel: string;
  /** Settings rendered on the server: mode switch, language, theme, logout */
  children: ReactNode;
}) {
  const pathname = usePathname();
  // Open on the page where it was opened: navigating anywhere closes it without an effect
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (v: boolean) => setOpenOn(v ? pathname : null);
  const primary = links.slice(0, 4);
  const rest = [...links.slice(4), ...extraLinks];

  // Lock page scroll while the sheet is open
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <nav
        aria-label="Navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {primary.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] leading-tight font-semibold ${active ? "text-brand" : "text-muted"}`}
                >
                  <Icon name={l.href} />
                  <span className="max-w-full truncate">{l.label}</span>
                  {!!l.badge && (
                    <span className="tabular absolute top-1.5 right-[calc(50%-18px)] flex h-4 min-w-4 items-center justify-center rounded-pill bg-coral px-1 text-[10px] text-on-brand">
                      {l.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              className={`flex min-h-14 w-full cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] leading-tight font-semibold ${open ? "text-brand" : "text-muted"}`}
            >
              <Icon name="more" />
              {moreLabel}
            </button>
          </li>
        </ul>
      </nav>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label={moreLabel}>
          <button type="button" aria-label={closeLabel} onClick={() => setOpen(false)} className="sheet-backdrop absolute inset-0 cursor-default bg-black/40" />
          <div className="sheet-panel absolute inset-x-0 bottom-0 max-h-[85svh] overflow-y-auto rounded-t-lg bg-surface px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
            <span className="mx-auto mb-4 block h-1 w-10 rounded-pill bg-line" aria-hidden />
            <ul className="divide-y divide-line">
              {rest.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={`flex min-h-12 items-center gap-3 font-semibold ${isActive(pathname, l.href) ? "text-brand" : "text-ink"}`}>
                    <span className="text-muted">
                      <Icon name={l.href} />
                    </span>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            {/* Submitting a setting (language, theme, view, logout) closes the sheet */}
            <div className="mt-4 space-y-4 border-t border-line pt-4" onSubmitCapture={() => setOpen(false)}>
              {children}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
