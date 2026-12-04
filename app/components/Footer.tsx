import Link from "next/link";
import RepflowLogo from "@/components/brand/RepflowLogo";
import { downloadUrl } from "@/lib/app-links";

/**
 * Site footer. Columns, not one long line of legal links, so there's room
 * for the brand as the site grows.
 *
 * Planned, not yet built (add the link when the page exists): /programs,
 * /team, /journal, /whats-new, /press.
 *
 * /shop is the apparel coming-soon page. The real store will live at
 * shop.repflow.fitness on Shopify once there's something to sell; then
 * /shop needs a redirect there (next.config) and this link can point at it.
 */

const COACHES: { href: string; label: string }[] = [
  { href: "/coaches", label: "For coaches" },
  { href: "/become-coach", label: "Become a coach" },
  { href: "/sign-in", label: "Coach sign in" },
];

const LEGAL: { href: string; label: string }[] = [
  { href: "/privacy", label: "Privacy" },
  { href: "/consumer-health-privacy", label: "Consumer Health Data Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/community-guidelines", label: "Guidelines" },
  { href: "/takedown", label: "Request removal" },
];

function Column({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">
        {title}
      </h2>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="transition hover:text-lime-400">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-zinc-900 bg-black text-zinc-400">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <Link
              href="/"
              aria-label="Repflow home"
              className="inline-block rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              <RepflowLogo size="sm" />
            </Link>
            <p className="mt-4 max-w-xs text-sm text-zinc-500">
              The training app for everybody.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">
              App
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/features" className="transition hover:text-lime-400">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/exercises" className="transition hover:text-lime-400">
                  Exercises
                </Link>
              </li>
              <li>
                <a
                  href={downloadUrl()}
                  className="transition hover:text-lime-400"
                >
                  Get the app
                </a>
              </li>
              <li>
                <Link href="/support" className="transition hover:text-lime-400">
                  Support
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition hover:text-lime-400">
                  About
                </Link>
              </li>
              <li>
                <Link href="/shop" className="transition hover:text-lime-400">
                  Shop
                </Link>
              </li>
            </ul>
          </div>

          <Column title="Coaches" links={COACHES} />
          <Column title="Legal" links={LEGAL} />
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-zinc-900 pt-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
          <span>© {year} Repflow</span>
          <span>
            Repflow&trade; · Not medical advice. Talk to a doctor before
            starting a new program.
          </span>
        </div>
      </div>
    </footer>
  );
}
