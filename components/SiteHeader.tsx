"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import RepflowLogo from "@/components/brand/RepflowLogo";
import { downloadUrl } from "@/lib/app-links";

/** Pages with their own top: the coach portal (CoachHeader) and sign-in. */
const OWN_HEADER = ["/sign-in", "/clients", "/leads", "/library", "/billing"];

/** Pages a coach's client opens (the intake form, its delete link from
 *  the email): the logo only, no sign-in link. */
const CLIENT_FACING = ["/c/", "/intake/", "/pay/"];

/**
 * The public nav. Add a route here when its page exists — a link to a page
 * that isn't built yet is a 404 in the top bar of every page on the site.
 * Planned, not yet built: /programs, /team, /journal.
 *
 * /shop is the apparel coming-soon page. The real store will live at
 * shop.repflow.fitness on Shopify once there's something to sell; then
 * /shop needs a redirect there (next.config) and this link can point at it.
 *
 * The full nav shows from lg (1024px); below that, the menu button. Six
 * links plus the two buttons need about 780px, so at md (768px) the
 * buttons wrapped onto two lines.
 */
const NAV: { href: string; label: string }[] = [
  { href: "/features", label: "Features" },
  { href: "/exercises", label: "Exercises" },
  { href: "/coaches", label: "Coaches" },
  { href: "/about", label: "About" },
  { href: "/support", label: "Support" },
  { href: "/shop", label: "Shop" },
];

function under(pathname: string, prefixes: string[]) {
  return prefixes.some(
    (p) => pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`),
  );
}

/**
 * The site's top bar on every public page (root layout): the lime R and
 * "Repflow" linking home, the public nav, Get the app, and
 * Dashboard / Coach sign in.
 */
export default function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const { user, loading } = useAuth();
  // The path the menu was opened on. Deriving `open` from it means a
  // navigation closes the menu with no effect that sets state.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const open = menuPath === pathname;

  if (under(pathname, OWN_HEADER)) return null;
  const clientFacing = under(pathname, CLIENT_FACING);

  const accountHref = user ? "/clients" : "/sign-in";
  const accountLabel = user ? "Dashboard" : "Coach sign in";

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-900 bg-black/85 backdrop-blur">
      <div
        className={`mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 ${
          clientFacing ? "h-14" : "h-16"
        }`}
      >
        <Link
          href="/"
          aria-label="Repflow home"
          className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          <RepflowLogo size={clientFacing ? "sm" : "md"} />
        </Link>

        {!clientFacing && (
          <>
            {/* Desktop */}
            <nav className="hidden items-center gap-7 lg:flex">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm transition hover:text-white ${
                    under(pathname, [item.href])
                      ? "text-white"
                      : "text-zinc-400"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="hidden items-center gap-3 lg:flex">
              {!loading && (
                <Link
                  href={accountHref}
                  className="whitespace-nowrap rounded-full border border-zinc-800 px-4 py-1.5 text-sm text-zinc-300 transition hover:border-zinc-700 hover:text-white"
                >
                  {accountLabel}
                </Link>
              )}
              <a
                href={downloadUrl()}
                className="whitespace-nowrap rounded-full bg-brand px-4 py-1.5 text-sm font-bold text-black transition hover:opacity-90"
              >
                Get the app
              </a>
            </div>

            {/* Mobile toggle */}
            <button
              type="button"
              onClick={() => setMenuPath(open ? null : pathname)}
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="rounded-md p-2 text-zinc-300 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {open ? (
                  <path d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </>
        )}
      </div>

      {/* Mobile menu */}
      {!clientFacing && open && (
        <div
          id="site-menu"
          className="border-t border-zinc-900 bg-black px-4 pb-6 pt-2 lg:hidden"
        >
          <nav className="flex flex-col">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="border-b border-zinc-900 py-3 text-zinc-300 transition hover:text-white"
              >
                {item.label}
              </Link>
            ))}
            {!loading && (
              <Link
                href={accountHref}
                className="border-b border-zinc-900 py-3 text-zinc-300 transition hover:text-white"
              >
                {accountLabel}
              </Link>
            )}
          </nav>
          <a
            href={downloadUrl()}
            className="mt-5 block rounded-full bg-brand px-4 py-3 text-center font-bold text-black transition hover:opacity-90"
          >
            Get the app
          </a>
        </div>
      )}
    </header>
  );
}
