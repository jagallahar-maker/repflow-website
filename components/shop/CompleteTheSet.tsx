"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import type { ProductImage } from "@/lib/shop-products";
import { matchFor, pickIndex, type VariantKey } from "@/lib/shop-variants";

/** Another piece of the set: its default image, and each variant's first. */
export type SetPieceCard = {
  slug: string;
  name: string;
  image: ProductImage;
  variants: (VariantKey & { image: ProductImage })[];
};

export type SetCards = { slug: string; name: string; pieces: SetPieceCard[] };

const CARD_SIZES = "(min-width: 1024px) 170px, (min-width: 640px) 30vw, 45vw";

/**
 * "Complete the set": for each set the product is in, its name and a small
 * card per other piece (image and name, a link to its page). Each card
 * shows the piece in the variant that matches the one on screen (same
 * style and color, else the same style, else its default) and its link
 * carries that choice (lib/shop-variants.ts matchFor).
 */
function Sets({ sets, current }: { sets: SetCards[]; current?: VariantKey }) {
  return (
    <>
      {sets.map((s) => (
        <section key={s.slug} className="mt-10 border-t border-zinc-900 pt-8">
          <h2 className="text-xs font-bold uppercase tracking-wide text-zinc-500">
            Complete the set
          </h2>
          <p className="mt-1 text-lg font-bold">{s.name}</p>
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {s.pieces.map((p) => {
              const m = matchFor(p.variants, current);
              const image = m.index >= 0 ? p.variants[m.index].image : p.image;
              return (
                <li key={p.slug}>
                  <Link
                    href={`/shop/${p.slug}${m.query}`}
                    className="group block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
                  >
                    <div className="aspect-square overflow-hidden rounded-lg border border-zinc-900 bg-zinc-950">
                      <Image
                        src={image.src}
                        // The name below says what it is.
                        alt=""
                        width={image.width}
                        height={image.height}
                        sizes={CARD_SIZES}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="mt-2 text-sm font-semibold transition group-hover:text-brand">
                      {p.name}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

/** The variant on screen, from the address (as the images above read it). */
function FromAddress({ sets, variants }: { sets: SetCards[]; variants: VariantKey[] }) {
  const params = useSearchParams();
  const i = pickIndex(variants, {
    style: params.get("style"),
    color: params.get("color"),
    variant: params.get("variant"),
  });
  return <Sets sets={sets} current={variants[i]} />;
}

/**
 * [variants]: the product's own (keys only). The page is built ahead of
 * time with its first variant; in the browser the address's takes over.
 */
export default function CompleteTheSet({
  sets,
  variants,
}: {
  sets: SetCards[];
  variants: VariantKey[];
}) {
  if (sets.length === 0) return null;
  return (
    <Suspense fallback={<Sets sets={sets} current={variants[0]} />}>
      <FromAddress sets={sets} variants={variants} />
    </Suspense>
  );
}
