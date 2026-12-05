"use client";

import { useState } from "react";
import ProductGallery from "@/components/shop/ProductGallery";
import type { Product } from "@/lib/shop-products";

/**
 * A product's images, and for a product with color variants (the
 * manifest's "variants", e.g. White R and Lime R), a button per color that
 * swaps the gallery to that color's images. The first color shows first,
 * as on the shop card.
 */
export default function ProductImages({ product }: { product: Product }) {
  const [active, setActive] = useState(0);
  const variants = product.variants;
  const current = variants[active];

  return (
    <div>
      <ProductGallery
        // A new gallery per color: it starts again at the first image.
        key={current?.name ?? "all"}
        name={current ? `${product.name}, ${current.name}` : product.name}
        images={current?.images ?? product.images}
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
                onClick={() => setActive(i)}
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
