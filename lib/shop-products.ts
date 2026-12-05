import manifest from "@/public/shop/manifest.json";

/**
 * The Repflow apparel line.
 *
 * public/shop/ is the store/ folder of the Tapstitch mockups, copied as is:
 * one folder per product (public/shop/{slug}/{file}) and manifest.json:
 *   products: slug, name, category, images (display order), and optionally
 *     a description and variants ({name, images}: the color buttons on the
 *     product page, the first one on the card);
 *   sets: slug, name, products (slugs): pieces shown together at
 *     /shop/{set slug}.
 * The images, their order, variants and descriptions come from the
 * manifest. This file adds what it doesn't have: the order of the
 * products, the names the shop already used, and extra lines.
 *
 * To update the line: replace public/shop/ with the new store/ folder.
 * A product in the manifest but not in LINE still shows, at the end, under
 * its manifest name. A product in LINE but not in the manifest doesn't
 * show (there are no images for it).
 *
 * No prices here on purpose. Nothing is for sale yet, and a price in the
 * data is a price that leaks onto the page by accident.
 */

type ManifestProduct = {
  slug: string;
  name: string;
  category: string;
  images: string[];
  description?: string;
  variants?: { name: string; images: string[] }[];
};

type ManifestSet = {
  slug: string;
  name: string;
  products: string[];
};

type Manifest = {
  products: ManifestProduct[];
  sets?: ManifestSet[];
};

export type ProductImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type ProductVariant = {
  /** The button's label ("White R", "Lime R"). */
  name: string;
  images: ProductImage[];
};

export type Product = {
  /** The manifest slug; also the page's URL, /shop/{slug}. */
  slug: string;
  name: string;
  /** The manifest's category ("tees", "tanks"...). Not shown yet. */
  category: string;
  description?: string;
  /** A line under the description, with a link (the 17.7 tank's 988). */
  note?: { text: string; href: string };
  /**
   * At least one: the first variant's images when there are variants
   * (what the card shows), else all of them, in the manifest's order.
   */
  images: ProductImage[];
  /** Two or more, or none. */
  variants: ProductVariant[];
};

export type ProductSet = {
  /** The manifest slug; also the page's URL, /shop/{slug}. */
  slug: string;
  name: string;
  /** Its pieces, in the manifest's order (at least two). */
  products: Product[];
};

/**
 * Every mockup is a 1400px square JPEG (checked 2026-12-05: all 97). If a
 * new batch comes in another size, give each image its own size here.
 */
const IMAGE_SIZE = 1400;

/**
 * The display order, by kind. The products the shop opened with keep the
 * names it used then (sweats-r takes the manifest's new name, since the
 * manifest renamed it); the rest use the manifest's name. A description
 * here is used only when the manifest has none.
 */
const LINE: {
  slug: string;
  name?: string;
  description?: string;
  note?: { text: string; href: string };
}[] = [
  // Tees
  { slug: "tee-nobody-cares", name: "Nobody Cares / Train Harder Tee" },
  { slug: "tee-strength", name: "Strength Tee" },
  { slug: "tee-resilient", name: "Resilient Tee" },
  { slug: "tee-growth", name: "Growth Tee" },
  { slug: "tee-results", name: "Results Tee" },
  { slug: "tee-progress", name: "Progress Tee" },
  { slug: "tee-run", name: "Run Tee" },
  { slug: "tee-only-competing" },
  { slug: "tee-echo-stack" },
  { slug: "tee-rir-0" },
  { slug: "performance-tee-run", name: "Run Performance Tee" },
  { slug: "performance-tee-r", name: "R Performance Tee" },
  { slug: "polo-quarter-zip-r" },
  // Tanks
  { slug: "muscle-tank-repflow-training", name: "Repflow Training Muscle Tank" },
  { slug: "tank-grind", name: "Grind Tank" },
  { slug: "tank-crewneck-r" },
  { slug: "tank-boxy-french-terry-r" },
  {
    slug: "tank-17-7",
    note: { text: "Veterans Crisis Line: call 988, press 1", href: "tel:988" },
  },
  // Hoodies
  {
    slug: "hoodie-heavyweight-repflow-training",
    name: "Repflow Training Heavyweight Hoodie",
  },
  {
    slug: "hoodie-performance-repflow-training",
    name: "Repflow Training Performance Pullover",
  },
  { slug: "quarter-zip-r" },
  // Bottoms
  { slug: "sweats-r" },
  { slug: "shorts-2in1-r" },
  { slug: "shorts-training-r" },
  // Women
  { slug: "leggings-r" },
  { slug: "biker-shorts-r" },
  { slug: "sports-bra-strappy" },
  { slug: "sports-bra-crossover" },
  { slug: "yoga-jacket-r" },
  { slug: "yoga-shrug-r" },
  { slug: "cropped-hoodie-nobody-cares" },
  { slug: "wide-leg-sweats-women-r" },
  { slug: "straight-leg-sweats-women-r" },
  // Headwear
  { slug: "cap-5-panel-r" },
  { slug: "cap-flat-bill-r" },
  {
    slug: "cap-golf-rope-r",
    description: "The R is stitched upside down on purpose.",
  },
  { slug: "beanie-cuffed-r" },
  { slug: "beanie-fisherman-r" },
  // Accessories
  { slug: "bag-crossbody-r" },
];

/**
 * The view, from the file name: "cap-flat-bill-r-02-left-front.jpg" is
 * "left front". A trailing number ("front-2") is dropped, and so is the
 * variant's color ("front-lime" in the Lime R variant is "front").
 */
function viewOf(slug: string, file: string, variant?: string): string {
  const color = variant?.split(" ")[0]?.toLowerCase();
  const words = file
    .replace(/\.[a-z]+$/i, "")
    .slice(slug.length)
    .replace(/^-\d+-/, "")
    .replace(/-\d+$/, "")
    .split("-")
    .filter((w) => w && w !== color);
  return words.join(" ");
}

function image(
  slug: string,
  name: string,
  file: string,
  variant?: string,
): ProductImage {
  const view = viewOf(slug, file, variant);
  return {
    src: `/shop/${slug}/${file}`,
    alt: [name, variant, view].filter(Boolean).join(", "),
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
  };
}

function toProduct(
  entry: ManifestProduct,
  extra?: (typeof LINE)[number],
): Product {
  const name = extra?.name ?? entry.name;
  const variants = (entry.variants ?? [])
    .filter((v) => v.images.length > 0)
    .map((v) => ({
      name: v.name,
      images: v.images.map((f) => image(entry.slug, name, f, v.name)),
    }));
  return {
    slug: entry.slug,
    name,
    category: entry.category,
    description: entry.description?.trim() || extra?.description,
    note: extra?.note,
    images:
      variants.length > 1
        ? variants[0].images
        : entry.images.map((f) => image(entry.slug, name, f)),
    variants: variants.length > 1 ? variants : [],
  };
}

const MANIFEST = manifest as Manifest;
const ENTRIES = MANIFEST.products.filter((e) => e.images.length > 0);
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

/**
 * The sets, with only the pieces that exist (a set needs two). A set's
 * slug shares /shop/{slug} with the products, so it must not be one of
 * theirs: the build fails rather than hide either page.
 */
export const SETS: ProductSet[] = (MANIFEST.sets ?? []).flatMap((s) => {
  if (BY_SLUG.has(s.slug)) {
    throw new Error(`Shop: set "${s.slug}" has a product's slug`);
  }
  const products = s.products.flatMap((slug) => {
    const p = BY_SLUG.get(slug);
    return p ? [p] : [];
  });
  return products.length >= 2 ? [{ slug: s.slug, name: s.name, products }] : [];
});

const SET_BY_SLUG = new Map(SETS.map((s) => [s.slug, s]));

export function productBySlug(slug: string): Product | undefined {
  return BY_SLUG.get(slug);
}

export function setBySlug(slug: string): ProductSet | undefined {
  return SET_BY_SLUG.get(slug);
}
