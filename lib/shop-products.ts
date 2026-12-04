/**
 * The Repflow apparel line, in display order.
 *
 * Images live in public/shop/ and are referenced from the web root, so
 * "/shop/strength-tee-front.webp" is public/shop/strength-tee-front.webp.
 * They're Tapstitch mockups (square), converted to WebP at 1200px; the
 * originals stay out of the repo.
 *
 * `back` is optional. A card with one swaps to it on hover (desktop) or on
 * tap (mobile); a card without one is a plain image. The two performance
 * tees share one back image (performance-tee-back.webp), so it's stored
 * once.
 *
 * No prices here on purpose. Nothing is for sale yet, and a price in the
 * data is a price that leaks onto the page by accident.
 */
export type Product = {
  /** Also the front image's filename stem. */
  id: string;
  name: string;
  front: string;
  back?: string;
};

export const PRODUCTS: Product[] = [
  {
    id: "nobody-cares-tee",
    name: "Nobody Cares / Train Harder Tee",
    front: "/shop/nobody-cares-tee-front.webp",
    back: "/shop/nobody-cares-tee-back.webp",
  },
  {
    id: "strength-tee",
    name: "Strength Tee",
    front: "/shop/strength-tee-front.webp",
  },
  {
    id: "resilient-tee",
    name: "Resilient Tee",
    front: "/shop/resilient-tee-front.webp",
  },
  {
    id: "growth-tee",
    name: "Growth Tee",
    front: "/shop/growth-tee-front.webp",
  },
  {
    id: "results-tee",
    name: "Results Tee",
    front: "/shop/results-tee-front.webp",
  },
  {
    id: "progress-tee",
    name: "Progress Tee",
    front: "/shop/progress-tee-front.webp",
  },
  {
    id: "run-tee",
    name: "Run Tee",
    front: "/shop/run-tee-front.webp",
  },
  {
    id: "run-performance-tee",
    name: "Run Performance Tee",
    front: "/shop/run-performance-tee-front.webp",
    back: "/shop/performance-tee-back.webp",
  },
  {
    id: "r-performance-tee",
    name: "R Performance Tee",
    front: "/shop/r-performance-tee-front.webp",
    back: "/shop/performance-tee-back.webp",
  },
  {
    id: "muscle-tank",
    name: "Repflow Training Muscle Tank",
    front: "/shop/muscle-tank-front.webp",
  },
  {
    id: "grind-tank",
    name: "Grind Tank",
    front: "/shop/grind-tank-front.webp",
    back: "/shop/grind-tank-back.webp",
  },
  {
    id: "heavyweight-hoodie",
    name: "Repflow Training Heavyweight Hoodie",
    front: "/shop/heavyweight-hoodie-front.webp",
  },
  {
    id: "performance-pullover",
    name: "Repflow Training Performance Pullover",
    front: "/shop/performance-pullover-front.webp",
  },
  {
    id: "barrel-leg-sweatpants",
    name: "Repflow Barrel Leg Sweatpants",
    front: "/shop/barrel-leg-sweatpants-front.webp",
  },
];
