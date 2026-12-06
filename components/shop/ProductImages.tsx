"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ProductGallery from "@/components/shop/ProductGallery";
import type { Product } from "@/lib/shop-products";
import {
  allColors,
  byOptions,
  colorOptions,
  pickIndex,
  queryOf,
  styleOptions,
  type VariantOption,
  type VariantQuery,
} from "@/lib/shop-variants";

/**
 * One row: "Style: White R" and a button per option. [swatches]: round
 * color swatches (from each option's hex) in place of text buttons; the
 * label then names the selected color ("Color: Navy Blue").
 */
function OptionRow({
  label,
  product,
  options,
  current,
  onPick,
  swatches = false,
}: {
  label: string;
  product: string;
  options: VariantOption[];
  current?: string;
  onPick?: (slug: string) => void;
  swatches?: boolean;
}) {
  const shown = options.find((o) => o.slug === current);
  return (
    <div className="mt-5" role="group" aria-label={`${product} ${label.toLowerCase()}`}>
      <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
        {label}:{" "}
        <span className="normal-case tracking-normal text-zinc-300">
          {shown?.name}
        </span>
      </p>
      {swatches ? (
        // A 44px tap target around each 28px swatch; -ml-2 lines the
        // first swatch up with the label.
        <div className="-ml-2 mt-1 flex flex-wrap">
          {options.map((o) => {
            const on = o.slug === current;
            return (
              <button
                key={o.slug}
                type="button"
                onClick={() => onPick?.(o.slug)}
                aria-pressed={on}
                aria-label={o.name}
                title={o.name}
                className="group flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-brand"
              >
                <span
                  aria-hidden="true"
                  // The neutral edge keeps white and light colors visible.
                  style={{ backgroundColor: o.hex }}
                  className={`h-7 w-7 rounded-full border border-zinc-500 transition ${
                    on
                      ? "ring-2 ring-brand ring-offset-2 ring-offset-black"
                      : "group-hover:border-zinc-200"
                  }`}
                />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          {options.map((o) => (
            <button
              key={o.slug}
              type="button"
              onClick={() => onPick?.(o.slug)}
              aria-pressed={o.slug === current}
              className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                o.slug === current
                  ? "border-brand bg-brand text-black"
                  : "border-zinc-700 text-zinc-200 hover:border-zinc-500"
              }`}
            >
              {o.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * A product's images and its variant buttons (lib/shop-variants.ts): a
 * Style row (text) and a Color row (swatches; only the selected style's
 * colors), or for variants with only a name, one row by name. A color
 * without a hex turns its row back into text buttons. [index]: the variant
 * shown.
 * [onPick]: what a button asks for; the page puts it in the address.
 */
function ProductImages({
  product,
  index = 0,
  onPick,
}: {
  product: Product;
  index?: number;
  onPick?: (q: VariantQuery) => void;
}) {
  const vs = product.variants;
  const current = vs[index] ?? vs[0];
  const options = byOptions(vs);
  const styles = options ? styleOptions(vs) : [];
  const colors = options && allColors(vs).length > 1 ? colorOptions(vs, current?.styleSlug) : [];

  return (
    <div>
      <ProductGallery
        // A new gallery per variant: it starts again at the first image.
        key={current?.slug ?? "all"}
        name={current ? `${product.name}, ${current.name}` : product.name}
        images={current?.images ?? product.images}
      />

      {styles.length > 1 ? (
        <OptionRow
          label="Style"
          product={product.name}
          options={styles}
          current={current?.styleSlug}
          // The color stays when the new style has it.
          onPick={(style) => onPick?.({ style, color: current?.colorSlug })}
        />
      ) : null}

      {colors.length > 0 ? (
        <OptionRow
          label="Color"
          product={product.name}
          options={colors}
          current={current?.colorSlug}
          onPick={(color) => onPick?.({ style: current?.styleSlug, color })}
          swatches={colors.every((c) => c.hex)}
        />
      ) : null}

      {!options && vs.length > 1 ? (
        <OptionRow
          label="Color"
          product={product.name}
          options={vs.map((v) => ({ name: v.name, slug: v.slug }))}
          current={current?.slug}
          onPick={(variant) => onPick?.({ variant })}
        />
      ) : null}
    </div>
  );
}

/**
 * The variant the address names (?style=white-r&color=pink), and buttons
 * that change the address. The address is the only place the choice is
 * kept, so "Complete the set" on the same page follows it too.
 */
function FromAddress({ product }: { product: Product }) {
  const params = useSearchParams();
  const vs = product.variants;
  const index = pickIndex(vs, {
    style: params.get("style"),
    color: params.get("color"),
    variant: params.get("variant"),
  });

  function pick(q: VariantQuery) {
    const next = new URLSearchParams(window.location.search);
    for (const k of ["style", "color", "variant"]) next.delete(k);
    for (const [k, v] of Object.entries(queryOf(vs[pickIndex(vs, q)], vs))) {
      next.set(k, v);
    }
    window.history.replaceState(null, "", `?${next.toString()}`);
  }

  return <ProductImages product={product} index={index} onPick={pick} />;
}

/**
 * The product page's images. The page is built ahead of time, without the
 * address, so it holds the first variant; in the browser the variant the
 * address names takes its place.
 */
export function ProductImagesFromAddress({ product }: { product: Product }) {
  if (product.variants.length < 2) return <ProductImages product={product} />;
  return (
    <Suspense fallback={<ProductImages product={product} />}>
      <FromAddress product={product} />
    </Suspense>
  );
}
