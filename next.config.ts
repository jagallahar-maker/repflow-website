import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
