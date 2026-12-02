import type { MetadataRoute } from "next";

/**
 * Served at /robots.txt.
 *
 * Everything public is crawlable. Disallowed: the coach portal and sign-in
 * (private, and nothing there is useful in search), the client-facing
 * intake, delete and payment pages (per-person links, already noindex), and
 * the API routes.
 *
 * Note that robots.txt is a crawling instruction, not access control — it's
 * a public file and it tells anyone reading it what these paths are. The
 * real protection on all of it is the auth check and the Firestore rules.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/billing",
        "/c/",
        "/clients",
        "/intake/",
        "/leads",
        "/library",
        "/pay/",
        "/sign-in",
      ],
    },
    sitemap: "https://www.repflow.fitness/sitemap.xml",
  };
}
