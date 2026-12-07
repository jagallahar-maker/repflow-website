import type { NextConfig } from "next";
import { SHOP_STORE_URL } from "./lib/app-links";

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
};

export default nextConfig;
