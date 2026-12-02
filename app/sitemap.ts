import type { MetadataRoute } from "next";

/**
 * The site's sitemap, served at /sitemap.xml. app/robots.ts points at it.
 *
 * Public, indexable pages only. The coach portal (/clients, /leads,
 * /library, /billing), /sign-in and the client-facing pages (/c/,
 * /intake/, /pay/) are left out on purpose and disallowed in robots.ts:
 * they're private, per-coach or per-client.
 *
 * Bump SITE_UPDATED when a batch of pages changes. A fixed date is better
 * than new Date() here: new Date() would claim every page changed on every
 * deploy, which crawlers learn to ignore.
 *
 * TODO when the exercise library ships: append one entry per exercise from
 * lib/exercise-catalog.ts.
 */

const BASE = "https://www.repflow.fitness";

const SITE_UPDATED = new Date("2026-12-02");

type Entry = {
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
};

const PAGES: Entry[] = [
  { path: "/", priority: 1, changeFrequency: "monthly" },
  { path: "/features", priority: 0.9, changeFrequency: "monthly" },
  { path: "/coaches", priority: 0.8, changeFrequency: "monthly" },
  // Not /become-coach: it's behind sign-in (signed-out visitors are
  // redirected to /sign-in), so a crawler only ever sees the redirect.
  { path: "/support", priority: 0.5, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/consumer-health-privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/community-guidelines", priority: 0.3, changeFrequency: "yearly" },
  { path: "/takedown", priority: 0.2, changeFrequency: "yearly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({
    url: `${BASE}${p.path}`,
    lastModified: SITE_UPDATED,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
