import type { MetadataRoute } from "next";
import { EXERCISE_CATALOG } from "@/lib/exercise-catalog";
import { ALL_PRODUCTS } from "@/lib/shop-products";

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
 * Then one entry per exercise in lib/exercise-catalog.ts (/exercises/{id}).
 * Bump EXERCISES_UPDATED when the catalog is regenerated.
 *
 * Then one per apparel product (/shop/{slug}, lib/shop-products.ts; sets
 * have no pages, and a ?style= / ?color= link is the same page). Bump
 * SHOP_UPDATED when public/shop/ gets new mockups.
 */

const BASE = "https://www.repflow.fitness";

const SITE_UPDATED = new Date("2026-12-02");

/** The exercise pages (the index and one per catalog entry). */
const EXERCISES_UPDATED = new Date("2026-12-03");

/** /shop and the product pages. */
const SHOP_UPDATED = new Date("2026-12-06");

type Entry = {
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  /** Defaults to SITE_UPDATED. */
  updated?: Date;
};

const PAGES: Entry[] = [
  { path: "/", priority: 1, changeFrequency: "monthly" },
  { path: "/features", priority: 0.9, changeFrequency: "monthly" },
  { path: "/coaches", priority: 0.8, changeFrequency: "monthly" },
  // The apparel coming-soon page. When the store moves to
  // shop.repflow.fitness, /shop redirects there and leaves this list.
  { path: "/shop", priority: 0.8, changeFrequency: "monthly", updated: SHOP_UPDATED },
  { path: "/about", priority: 0.7, changeFrequency: "yearly" },
  {
    path: "/exercises",
    priority: 0.7,
    changeFrequency: "monthly",
    updated: EXERCISES_UPDATED,
  },
  // Not /become-coach: it's behind sign-in (signed-out visitors are
  // redirected to /sign-in), so a crawler only ever sees the redirect.
  { path: "/support", priority: 0.5, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/consumer-health-privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/community-guidelines", priority: 0.3, changeFrequency: "yearly" },
  { path: "/takedown", priority: 0.2, changeFrequency: "yearly" },
];

const EXERCISES: Entry[] = EXERCISE_CATALOG.map((e) => ({
  path: `/exercises/${e.id}`,
  priority: 0.6,
  changeFrequency: "yearly",
  updated: EXERCISES_UPDATED,
}));

const SHOP: Entry[] = ALL_PRODUCTS.map((p) => ({
  path: `/shop/${p.slug}`,
  priority: 0.5,
  changeFrequency: "monthly",
  updated: SHOP_UPDATED,
}));

export default function sitemap(): MetadataRoute.Sitemap {
  return [...PAGES, ...EXERCISES, ...SHOP].map((p) => ({
    url: `${BASE}${p.path}`,
    lastModified: p.updated ?? SITE_UPDATED,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
