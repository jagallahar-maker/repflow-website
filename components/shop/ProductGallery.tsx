"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { ProductImage } from "@/lib/shop-products";

/** The gallery column: half of the max-w-6xl page from lg, else full width. */
const MAIN_SIZES =
  "(min-width: 1200px) 552px, (min-width: 1024px) calc(50vw - 48px), calc(100vw - 48px)";

/**
 * Every image of one product, in the manifest's order: a track that swipes
 * on a phone (CSS scroll snap, one image per swipe) and thumbnails that
 * jump to an image. The thumbnail of the image on screen is outlined.
 *
 * Image 1 loads first, at high priority (it's the top of the page), unless
 * [eager] is off (a set page's lower pieces). The others load lazily, as
 * the track nears them. Thumbnails are small and next to image 1, so they
 * load with it.
 */
export default function ProductGallery({
  name,
  images,
  eager = true,
}: {
  name: string;
  images: ProductImage[];
  eager?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const many = images.length > 1;

  function onScroll() {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    setActive(Math.min(images.length - 1, Math.max(0, i)));
  }

  function show(i: number) {
    const el = track.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: i * el.clientWidth, behavior: still ? "auto" : "smooth" });
  }

  return (
    <div>
      <div
        ref={track}
        onScroll={many ? onScroll : undefined}
        // Focusable so the arrow keys scroll it, like any scroll area.
        tabIndex={many ? 0 : undefined}
        role={many ? "region" : undefined}
        aria-roledescription={many ? "carousel" : undefined}
        aria-label={many ? `${name} photos` : undefined}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xl border border-zinc-900 bg-zinc-950 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand [&::-webkit-scrollbar]:hidden"
      >
        {images.map((img, i) => (
          <div
            key={img.src}
            role={many ? "group" : undefined}
            aria-roledescription={many ? "slide" : undefined}
            aria-label={many ? `${i + 1} of ${images.length}` : undefined}
            className="w-full shrink-0 snap-center snap-always"
          >
            <Image
              src={img.src}
              alt={img.alt}
              width={img.width}
              height={img.height}
              sizes={MAIN_SIZES}
              loading={eager && i === 0 ? "eager" : "lazy"}
              fetchPriority={eager && i === 0 ? "high" : undefined}
              className="h-auto w-full"
            />
          </div>
        ))}
      </div>

      {many ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {images.map((img, i) => (
            <li key={img.src}>
              <button
                type="button"
                onClick={() => show(i)}
                aria-label={`Show image ${i + 1} of ${images.length}`}
                aria-current={i === active ? "true" : undefined}
                className={`block h-16 w-16 overflow-hidden rounded-lg border bg-zinc-950 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  i === active
                    ? "border-brand"
                    : "border-zinc-800 opacity-60 hover:opacity-100"
                }`}
              >
                <Image
                  src={img.src}
                  alt=""
                  width={img.width}
                  height={img.height}
                  sizes="64px"
                  loading={eager ? "eager" : "lazy"}
                  className="h-full w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
