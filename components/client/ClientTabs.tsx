"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * The client page's tab row. Each tab is a real route, so it only loads
 * its own data: a coach opening Messages doesn't wait for 300 workouts.
 *
 * Scrolls sideways on a phone rather than wrapping to two rows.
 */
export default function ClientTabs({
  clientId,
  showBilling,
}: {
  clientId: string;
  showBilling: boolean;
}) {
  const pathname = usePathname() ?? "";
  const base = `/clients/${clientId}`;

  const tabs: { href: string; label: string }[] = [
    { href: base, label: "Overview" },
    { href: `${base}/training`, label: "Training" },
    { href: `${base}/body`, label: "Body" },
    { href: `${base}/nutrition`, label: "Nutrition" },
    { href: `${base}/checkins`, label: "Check-ins" },
    { href: `${base}/messages`, label: "Messages" },
    { href: `${base}/plan`, label: "Plan" },
    ...(showBilling ? [{ href: `${base}/billing`, label: "Billing" }] : []),
  ];

  return (
    <nav className="mt-5 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-2 border-b border-zinc-900 pb-px">
        {tabs.map((t) => {
          // Overview is the index route, so it only matches exactly.
          const active = t.href === base ? pathname === base : pathname.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`inline-block whitespace-nowrap border-b-2 px-3 py-2 text-sm transition ${
                  active
                    ? "border-[#9EFD06] font-semibold text-white"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
