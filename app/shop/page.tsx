import type { Metadata } from "next";
import NotifyForm from "@/components/shop/NotifyForm";
import ProductGrid, { SetGrid } from "@/components/shop/ProductGrid";
import { EXCLUSIVES, PRODUCTS, SETS } from "@/lib/shop-products";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Repflow apparel is coming soon: tees, tanks, hoodies, sweats, shorts, leggings, sports bras, caps, beanies, a crossbody bag and matching sets. Leave your email to hear when the line drops.",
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
          {/* Exclusives first (display only: never counted in the line or
              sold; lib/shop-products.ts), then sets, pieces made to go
              together. The shop has no category filters, so everything
              else is one grid below. */}
          {EXCLUSIVES.length > 0 ? (
            <div className="mb-16">
              <h2 className="text-2xl font-black tracking-tight">Exclusives</h2>
              <div className="mt-6">
                <ProductGrid products={EXCLUSIVES} eager />
              </div>
            </div>
          ) : null}

          {SETS.length > 0 ? (
            <div className="mb-16">
              <h2 className="text-2xl font-black tracking-tight">Sets</h2>
              <div className="mt-6">
                <SetGrid sets={SETS} eager={EXCLUSIVES.length === 0} />
              </div>
            </div>
          ) : null}

          <h2 className="text-2xl font-black tracking-tight">All pieces</h2>
          <div className="mt-6">
            <ProductGrid
              products={PRODUCTS}
              eager={EXCLUSIVES.length === 0 && SETS.length === 0}
            />
          </div>

          <p className="mt-14 text-sm text-zinc-600">
            Mockups. Final garments may differ. Nothing on this page is for
            sale yet.
          </p>
        </div>
      </section>
    </main>
  );
}
