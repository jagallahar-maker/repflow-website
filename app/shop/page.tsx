import type { Metadata } from "next";
import NotifyForm from "@/components/shop/NotifyForm";
import { toCard } from "@/components/shop/ProductGrid";
import ShopBrowser from "@/components/shop/ShopBrowser";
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
      <section className="px-6 pt-20 pb-12 sm:pt-28">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Repflow Apparel. Coming soon.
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
            Mockups. Final garments may differ. Nothing on this page is for
            sale yet.
          </p>
        </div>
      </section>
    </main>
  );
}
