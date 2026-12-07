import type { NextConfig } from "next";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/**
 * A fingerprint of everything in public/shop/ (names and bytes), so the
 * shop's image addresses change whenever a mockup does (2026-12-06: the 3D
 * mockups reused 106 old file names). lib/shop-products.ts adds it to every
 * image as ?v=; the image optimizer, Vercel's cache and browsers all key on
 * the full address, so none of them can show a replaced image. It only
 * changes when the files do, so an unchanged shop keeps its cache.
 */
function shopImageVersion(): string {
  const root = path.join(process.cwd(), "public", "shop");
  const hash = createHash("sha256");
  const walk = (dir: string) => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    );
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        walk(full);
      } else {
        hash.update(path.relative(root, full).replaceAll("\\", "/"));
        hash.update("\0");
        hash.update(readFileSync(full));
      }
    }
  };
  walk(root);
  return hash.digest("hex").slice(0, 12);
}

const SHOP_IMAGE_VERSION = shopImageVersion();

const nextConfig: NextConfig = {
  env: { SHOP_IMAGE_VERSION },
  images: {
    // Next 16 optimizes a local image with a query string only when a
    // pattern names that exact query: the shop's ?v= (and nothing else).
    // Every other local image, as before: any path, no query string.
    localPatterns: [
      { pathname: "/shop/**", search: `?v=${SHOP_IMAGE_VERSION}` },
      { pathname: "/**", search: "" },
    ],
  },
  redirects() {
    return [
      // Sets have no pages any more (2026-12-05): each piece's page shows
      // "Complete the set". The old set pages were /shop/set-{name};
      // /shop/sets/... is covered too. lib/shop-products.ts refuses a
      // product slug these would catch.
      { source: "/shop/sets", destination: "/shop", permanent: true },
      { source: "/shop/sets/:path*", destination: "/shop", permanent: true },
      {
        source: "/shop/:slug(set-[a-z0-9-]+)",
        destination: "/shop",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
