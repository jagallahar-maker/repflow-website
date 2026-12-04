"use client";

import Image from "next/image";
import { useState } from "react";
import type { Product } from "@/lib/shop-products";

/**
 * One card. A product with a back image swaps to it on hover (desktop) and
 * on tap (mobile); without one the card is static and not interactive, so
 * it doesn't advertise a tap that does nothing.
 */
function Card({ product }: { product: Product }) {
  // One flag, set by a real mouse's hover or by a tap. Mouse events alone
  // don't work on phones: a tap also fires mouseenter, and nothing ever
  // fires mouseleave, so the card stuck on the back after the first tap.
  // Pointer events say which kind of pointer it was. A touch that turns
  // into a scroll ends in pointercancel, not pointerup, so scrolling past
  // a card doesn't flip it.
  const [flipped, setFlipped] = useState(false);
  const hasBack = Boolean(product.back);
  const showBack = hasBack && flipped;

  return (
    <li>
      <div
        className={`group relative aspect-square overflow-hidden rounded-xl border border-zinc-900 bg-zinc-950 ${
          hasBack ? "cursor-pointer" : ""
        }`}
        onPointerEnter={
          hasBack ? (e) => e.pointerType === "mouse" && setFlipped(true) : undefined
        }
        onPointerLeave={
          hasBack ? (e) => e.pointerType === "mouse" && setFlipped(false) : undefined
        }
        onPointerUp={
          hasBack ? (e) => e.pointerType !== "mouse" && setFlipped((v) => !v) : undefined
        }
      >
        <Image
          src={product.front}
          alt={product.name}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className={`object-cover transition-opacity duration-300 ${
            showBack ? "opacity-0" : "opacity-100"
          }`}
        />

        {product.back ? (
          <Image
            src={product.back}
            alt={`${product.name}, back`}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className={`object-cover transition-opacity duration-300 ${
              showBack ? "opacity-100" : "opacity-0"
            }`}
          />
        ) : null}

        <span className="absolute left-3 top-3 rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-black">
          Coming soon
        </span>

        {hasBack ? (
          <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs text-zinc-300 backdrop-blur">
            {showBack ? "Front" : "Back"}
          </span>
        ) : null}
      </div>

      <h2 className="mt-3 font-bold">{product.name}</h2>
    </li>
  );
}

export default function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <Card key={p.id} product={p} />
      ))}
    </ul>
  );
}
