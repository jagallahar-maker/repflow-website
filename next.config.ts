import type { NextConfig } from "next";
import { SHOP_STORE_URL } from "./lib/app-links";
import { FIREBASE_AUTH_HANDLER_ORIGIN } from "./lib/auth-domain";

const nextConfig: NextConfig = {
  redirects() {
    return [
      // The store is Shopify, the site's only shop (2026-12-07). The old
      // /shop pages (the apparel grid, product pages, and the set pages
      // before them) are gone; any old link lands in the store.
      { source: "/shop", destination: SHOP_STORE_URL, permanent: true },
      { source: "/shop/:slug*", destination: SHOP_STORE_URL, permanent: true },
    ];
  },
  rewrites() {
    return [
      // Firebase Auth's sign-in pages, served on this domain (a proxy, not
      // a redirect), so www.repflow.fitness is its own authDomain and
      // Safari's storage partitioning can't drop the sign-in state.
      // lib/auth-domain.ts has the why.
      {
        source: "/__/auth/:path*",
        destination: `${FIREBASE_AUTH_HANDLER_ORIGIN}/__/auth/:path*`,
      },
    ];
  },
};

export default nextConfig;
