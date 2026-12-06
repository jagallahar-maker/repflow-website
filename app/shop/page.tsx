import type { Metadata } from "next";
import NotifyForm from "@/components/shop/NotifyForm";
import { toCard } from "@/components/shop/ProductGrid";
import ShopBrowser from "@/components/shop/ShopBrowser";
import { SHOP_STORE_URL } from "@/lib/app-links";
import { CATEGORIES, EXCLUSIVES, PRODUCTS } from "@/lib/shop-products";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Repflow apparel is coming soon: tees, tanks, hoodies, sweats, shorts, leggings, sports bras, kids pieces, caps, beanies and a crossbody bag. Leave your email to hear when the line drops.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage() {
  return (
    <main className="bg-black text-white">
      {/* Friends and family early access: the released pieces are on the
          store (lib/shop-products.ts EARLY_ACCESS). Same tab. Text and
          button side by side at every width, so it stays slim. */}
      <section aria-label="Early access" className="border-b border-zinc-800 bg-zinc-950 px-6 py-2.5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <p className="text-[13px] font-semibold text-balance text-zinc-200 sm:text-sm">
            Friends and family early access is open. Have a code?
          </p>
          <a
            href={SHOP_STORE_URL}
            className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-brand px-4 text-sm sm:px-5 font-bold text-black transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Enter the shop
          </a>
        </div>
      </section>

      <section className="px-6 pt-20 pb-12 sm:pt-28">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Repflow Apparel. Early access now open.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-zinc-400">
            Built for the gym floor. Be first to know when it drops.
          </p>

          <div className="mt-10 max-w-xl">
            <NotifyForm />
          </div>
        </div>
      </section>

      <section className="px-6 pb-24">
        <div className="mx-auto max-w-6xl">
          {/* Filters by category, Exclusives (display only: never counted
              in the line or sold; lib/shop-products.ts) above All pieces.
              Sets have no section: each piece's page shows "Complete the
              set". */}
          <ShopBrowser
            categories={CATEGORIES}
            exclusives={EXCLUSIVES.map(toCard)}
            products={PRODUCTS.map(toCard)}
          />

          <p className="mt-14 text-sm text-zinc-600">
            Mockups. Final garments may differ. Early access pieces are
            available to friends and family with a code. Everything else is
            coming soon.
          </p>
        </div>
      </section>
    </main>
  );
}
