"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import ProductGallery from "@/components/shop/ProductGallery";
import type { Product } from "@/lib/shop-products";

/**
 * A product's images, and for a product with color variants (the
 * manifest's "variants", e.g. White R and Lime R), a button per color that
 * swaps the gallery to that color's images. [initial]: the color shown
 * first (the first one, as on the shop card, unless the address names
 * another). [syncUrl]: picking a color puts it in the address
 * (?variant=white-r), so a copied link opens on that color.
 * [eager]: its first image loads at once (the top of the page).
 */
export default function ProductImages({
  product,
  initial = 0,
  syncUrl = false,
  eager = true,
}: {
  product: Product;
  initial?: number;
  syncUrl?: boolean;
  eager?: boolean;
}) {
  const [active, setActive] = useState(initial);
  const variants = product.variants;
  const current = variants[active];

  function pick(i: number) {
    setActive(i);
    if (!syncUrl) return;
    const params = new URLSearchParams(window.location.search);
    params.set("variant", variants[i].slug);
    window.history.replaceState(null, "", `?${params.toString()}`);
  }

  return (
    <div>
      <ProductGallery
        // A new gallery per color: it starts again at the first image.
        key={current?.name ?? "all"}
        name={current ? `${product.name}, ${current.name}` : product.name}
        images={current?.images ?? product.images}
        eager={eager}
      />

      {variants.length > 1 ? (
        <div className="mt-5" role="group" aria-label={`${product.name} colors`}>
          <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
            Color:{" "}
            <span className="normal-case tracking-normal text-zinc-300">
              {current.name}
            </span>
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {variants.map((v, i) => (
              <button
                key={v.name}
                type="button"
                onClick={() => pick(i)}
                aria-pressed={i === active}
                className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  i === active
                    ? "border-brand bg-brand text-black"
                    : "border-zinc-700 text-zinc-200 hover:border-zinc-500"
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** The color the address asks for (?variant=white-r), else the first. */
function FromAddress({ product }: { product: Product }) {
  const wanted = useSearchParams().get("variant");
  const i = product.variants.findIndex((v) => v.slug === wanted);
  return <ProductImages product={product} initial={Math.max(0, i)} syncUrl />;
}

/**
 * The product page's images. The page is built ahead of time, without the
 * address, so it holds the first color; in the browser the color the
 * address names (a set's link: ?variant=white-r) takes its place.
 */
export function ProductImagesFromAddress({ product }: { product: Product }) {
  if (product.variants.length < 2) return <ProductImages product={product} />;
  return (
    <Suspense fallback={<ProductImages product={product} />}>
      <FromAddress product={product} />
    </Suspense>
  );
}
