"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ProductGrid, { type ShopCardData } from "@/components/shop/ProductGrid";
import type { ShopCategory } from "@/lib/shop-products";

const ALL = "all";

/**
 * Drop 01 (on sale on the store) first, then everything else in its order
 * (Justin, 2026-12-06).
 */
function availableFirst(cards: ShopCardData[]): ShopCardData[] {
  return [...cards.filter((c) => c.storeUrl), ...cards.filter((c) => !c.storeUrl)];
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-2xl font-black tracking-tight">{children}</h2>;
}

/**
 * The filters (All, then each category in order) and the cards. All shows
 * Exclusives (display only) above All pieces; a category shows its cards,
 * exclusives included under their own category. In each grid the Drop 01
 * pieces come first.
 */
function Browser({
  categories,
  exclusives,
  products,
  selected,
  onSelect,
}: {
  categories: ShopCategory[];
  exclusives: ShopCardData[];
  products: ShopCardData[];
  selected: string;
  onSelect?: (slug: string) => void;
}) {
  const chips = [{ slug: ALL, label: "All" }, ...categories];
  const category = categories.find((c) => c.slug === selected);

  return (
    <>
      <div
        role="group"
        aria-label="Filter by category"
        // One swipeable row on a phone, wrapped lines from sm.
        className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {chips.map((c) => {
          const on = c.slug === (category ? category.slug : ALL);
          return (
            <button
              key={c.slug}
              type="button"
              onClick={() => onSelect?.(c.slug)}
              aria-pressed={on}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                on
                  ? "border-brand bg-brand text-black"
                  : "border-zinc-700 text-zinc-200 hover:border-zinc-500"
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      <div className="mt-10">
        {category ? (
          <>
            <Heading>{category.label}</Heading>
            <div className="mt-6">
              <ProductGrid
                cards={availableFirst(
                  [...exclusives, ...products].filter(
                    (c) => c.category === category.slug,
                  ),
                )}
                eager
              />
            </div>
          </>
        ) : (
          <>
            {exclusives.length > 0 ? (
              <div className="mb-16">
                <Heading>Exclusives</Heading>
                <div className="mt-6">
                  <ProductGrid cards={exclusives} eager />
                </div>
              </div>
            ) : null}
            <Heading>All pieces</Heading>
            <div className="mt-6">
              <ProductGrid
                cards={availableFirst(products)}
                eager={exclusives.length === 0}
              />
            </div>
          </>
        )}
      </div>
    </>
  );
}

/** The category the address names (/shop?category=kids); a filter changes it. */
function FromAddress(props: {
  categories: ShopCategory[];
  exclusives: ShopCardData[];
  products: ShopCardData[];
}) {
  const selected = useSearchParams().get("category") ?? ALL;

  function select(slug: string) {
    const next = new URLSearchParams(window.location.search);
    if (slug === ALL) next.delete("category");
    else next.set("category", slug);
    const q = next.toString();
    window.history.replaceState(null, "", q ? `?${q}` : window.location.pathname);
  }

  return <Browser {...props} selected={selected} onSelect={select} />;
}

/**
 * /shop's filters and cards. The page is built ahead of time showing All
 * (every card in the HTML); in the browser the address's category takes
 * over, so Back from a product returns to the same filter.
 */
export default function ShopBrowser(props: {
  categories: ShopCategory[];
  exclusives: ShopCardData[];
  products: ShopCardData[];
}) {
  return (
    <Suspense fallback={<Browser {...props} selected={ALL} />}>
      <FromAddress {...props} />
    </Suspense>
  );
}
