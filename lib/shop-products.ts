import manifest from "@/public/shop/manifest.json";

/**
 * The Repflow apparel line.
 *
 * public/shop/ is the store/ folder of the Tapstitch mockups, copied as is:
 * one folder per product (public/shop/{slug}/{file}) and manifest.json,
 * which lists every product's slug, name, category and images in display
 * order. The images and their order come from the manifest. This file adds
 * what it doesn't have: the order of the products, the names the shop
 * already used, and descriptions.
 *
 * To update the line: replace public/shop/ with the new store/ folder.
 * A product in the manifest but not in LINE still shows, at the end, under
 * its manifest name. A product in LINE but not in the manifest doesn't
 * show (there are no images for it).
 *
 * No prices here on purpose. Nothing is for sale yet, and a price in the
 * data is a price that leaks onto the page by accident.
 */

type ManifestEntry = {
  slug: string;
  name: string;
  category: string;
  images: string[];
};

export type ProductImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type Product = {
  /** The manifest slug; also the page's URL, /shop/{slug}. */
  slug: string;
  name: string;
  /** The manifest's category ("tees", "headwear"...). Not shown yet. */
  category: string;
  description?: string;
  /** At least one, in the manifest's order. The first is the card's. */
  images: ProductImage[];
};

/**
 * Every mockup is a 1400px square JPEG (checked 2026-12-04: all 69). If a
 * new batch comes in another size, give each image its own size here.
 */
const IMAGE_SIZE = 1400;

/**
 * The display order. The 14 the shop opened with keep the names it used
 * then; the rest use the manifest's name.
 */
const LINE: { slug: string; name?: string; description?: string }[] = [
  { slug: "tee-nobody-cares", name: "Nobody Cares / Train Harder Tee" },
  { slug: "tee-strength", name: "Strength Tee" },
  { slug: "tee-resilient", name: "Resilient Tee" },
  { slug: "tee-growth", name: "Growth Tee" },
  { slug: "tee-results", name: "Results Tee" },
  { slug: "tee-progress", name: "Progress Tee" },
  { slug: "tee-run", name: "Run Tee" },
  { slug: "performance-tee-run", name: "Run Performance Tee" },
  { slug: "performance-tee-r", name: "R Performance Tee" },
  { slug: "muscle-tank-repflow-training", name: "Repflow Training Muscle Tank" },
  { slug: "tank-grind", name: "Grind Tank" },
  {
    slug: "hoodie-heavyweight-repflow-training",
    name: "Repflow Training Heavyweight Hoodie",
  },
  {
    slug: "hoodie-performance-repflow-training",
    name: "Repflow Training Performance Pullover",
  },
  { slug: "quarter-zip-r" },
  { slug: "sweats-r", name: "Repflow Barrel Leg Sweatpants" },
  { slug: "leggings-r" },
  { slug: "biker-shorts-r" },
  { slug: "sports-bra-strappy" },
  { slug: "sports-bra-crossover" },
  { slug: "yoga-jacket-r" },
  { slug: "yoga-shrug-r" },
  { slug: "cap-5-panel-r" },
  { slug: "cap-flat-bill-r" },
  {
    slug: "cap-golf-rope-r",
    description: "The R is stitched upside down on purpose.",
  },
  { slug: "beanie-cuffed-r" },
  { slug: "beanie-fisherman-r" },
  { slug: "bag-crossbody-r" },
];

/**
 * The view, from the file name: "cap-flat-bill-r-02-left-front.jpg" is
 * "left front". A trailing number ("front-2") is dropped.
 */
function viewOf(slug: string, file: string): string {
  return file
    .replace(/\.[a-z]+$/i, "")
    .slice(slug.length)
    .replace(/^-\d+-/, "")
    .replace(/-\d+$/, "")
    .replace(/-/g, " ");
}

function toProduct(
  entry: ManifestEntry,
  extra?: { name?: string; description?: string },
): Product {
  const name = extra?.name ?? entry.name;
  return {
    slug: entry.slug,
    name,
    category: entry.category,
    description: extra?.description,
    images: entry.images.map((file) => ({
      src: `/shop/${entry.slug}/${file}`,
      alt: `${name}, ${viewOf(entry.slug, file)}`,
      width: IMAGE_SIZE,
      height: IMAGE_SIZE,
    })),
  };
}

const ENTRIES = (manifest as ManifestEntry[]).filter((e) => e.images.length > 0);
const BY_MANIFEST_SLUG = new Map(ENTRIES.map((e) => [e.slug, e]));
const LISTED = new Set(LINE.map((l) => l.slug));

export const PRODUCTS: Product[] = [
  ...LINE.flatMap((l) => {
    const entry = BY_MANIFEST_SLUG.get(l.slug);
    return entry ? [toProduct(entry, l)] : [];
  }),
  ...ENTRIES.filter((e) => !LISTED.has(e.slug)).map((e) => toProduct(e)),
];

const BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));

export function productBySlug(slug: string): Product | undefined {
  return BY_SLUG.get(slug);
}
