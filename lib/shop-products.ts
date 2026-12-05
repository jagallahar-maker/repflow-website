import manifest from "@/public/shop/manifest.json";

/**
 * The Repflow apparel line.
 *
 * public/shop/ is the store/ folder of the Tapstitch mockups, copied as is:
 * one folder per product (public/shop/{slug}/{file}) and manifest.json:
 *   products: slug, name, category, images (display order), and optionally
 *     a description and variants ({name, images}: the color buttons on the
 *     product page, the first one on the card);
 *   sets: slug, name, products (slugs), and optionally a variant (a color
 *     name, e.g. "White R"): pieces shown together at /shop/{set slug}, in
 *     that color when there is one.
 * The images, their order, variants and descriptions come from the
 * manifest. This file adds what it doesn't have: the order of the
 * products, the names the shop already used, and extra lines.
 *
 * Exclusives (the manifest's "exclusive": true, e.g. the holiday Frosted R
 * pieces) are display only: their own section at the top of /shop with an
 * "Exclusive" badge, Coming soon like everything else, and their own page.
 * They are never part of the line: PRODUCTS leaves them out, so anything
 * that counts the line or will sell it (the email signup, a future "Shop
 * all" or add to cart) starts from PRODUCTS and checks isSellable().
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
  exclusive?: boolean;
};

type ManifestSet = {
  slug: string;
  name: string;
  products: string[];
  variant?: string;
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
  /** For links: "white-r" (/shop/{product}?variant=white-r). */
  slug: string;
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
  /**
   * Two or more, or none: a product with one color has no buttons, and
   * its images are that color's.
   */
  variants: ProductVariant[];
  /**
   * Display only (the manifest's "exclusive": true): shown in Exclusives,
   * never counted or sold. See isSellable.
   */
  exclusive: boolean;
};

/** One piece of a set, as the set shows it. */
export type SetPiece = {
  product: Product;
  /** The set's color of this piece, when the set has one and the piece comes in it. */
  variant?: ProductVariant;
  /** That color's images, else the product's (as on its card). */
  images: ProductImage[];
  /** Its page, with the set's color selected: /shop/{slug}?variant=white-r. */
  href: string;
};

export type ProductSet = {
  /** The manifest slug; also the page's URL, /shop/{slug}. */
  slug: string;
  name: string;
  /** The set's color ("White R"), when it has one. */
  variant?: string;
  /** Its pieces, in the manifest's order (at least two). */
  pieces: SetPiece[];
};

/**
 * Every mockup is a 1400px square JPEG (checked 2026-12-05: all 149). If a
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
  { slug: "tank-strength" },
  { slug: "tank-resilient" },
  { slug: "tank-growth" },
  { slug: "tank-results" },
  { slug: "tank-progress" },
  { slug: "tank-run" },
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
  { slug: "scrunch-leggings-r" },
  { slug: "biker-shorts-r" },
  { slug: "sports-bra-strappy" },
  { slug: "sports-bra-crossover" },
  { slug: "halter-tank-r" },
  { slug: "v-neck-tank-repflow-training" },
  { slug: "crop-long-sleeve-repflow-training" },
  { slug: "yoga-jacket-r" },
  { slug: "crop-jacket-r" },
  { slug: "yoga-shrug-r" },
  { slug: "open-front-shrug-r" },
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

/** "White R" → "white-r": a color in a link (?variant=white-r). */
export function variantSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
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
      slug: variantSlug(v.name),
      images: v.images.map((f) => image(entry.slug, name, f, v.name)),
    }));
  return {
    slug: entry.slug,
    name,
    category: entry.category,
    description: entry.description?.trim() || extra?.description,
    note: extra?.note,
    // One color: its images, labeled with it, and no buttons.
    images:
      variants.length > 0
        ? variants[0].images
        : entry.images.map((f) => image(entry.slug, name, f)),
    variants: variants.length > 1 ? variants : [],
    exclusive: entry.exclusive === true,
  };
}

const MANIFEST = manifest as Manifest;
const ENTRIES = MANIFEST.products.filter((e) => e.images.length > 0);
const BY_MANIFEST_SLUG = new Map(ENTRIES.map((e) => [e.slug, e]));
const LISTED = new Set(LINE.map((l) => l.slug));

const ALL: Product[] = [
  ...LINE.flatMap((l) => {
    const entry = BY_MANIFEST_SLUG.get(l.slug);
    return entry ? [toProduct(entry, l)] : [];
  }),
  ...ENTRIES.filter((e) => !LISTED.has(e.slug)).map((e) => toProduct(e)),
];

/**
 * The line: every product that isn't an exclusive. "All pieces" on /shop,
 * and what anything that counts or sells the line starts from.
 */
export const PRODUCTS: Product[] = ALL.filter((p) => !p.exclusive);

/** The exclusives, in manifest order: display only. */
export const EXCLUSIVES: Product[] = ALL.filter((p) => p.exclusive);

/** Every product with a page (/shop/{slug}): exclusives first, then the line. */
export const ALL_PRODUCTS: Product[] = [...EXCLUSIVES, ...PRODUCTS];

/**
 * Whether a product may be counted in the line or sold (a future "Shop
 * all" or add to cart): never an exclusive.
 */
export function isSellable(p: Product): boolean {
  return !p.exclusive;
}

const BY_SLUG = new Map(ALL_PRODUCTS.map((p) => [p.slug, p]));

/**
 * A set's piece. With the set's color: that color's images and a link that
 * opens the product page on it. A piece that doesn't come in the color (or
 * comes in one color only) shows its own images and links to its page.
 */
function toPiece(product: Product, color?: string): SetPiece {
  const variant = color
    ? product.variants.find((v) => v.slug === variantSlug(color))
    : undefined;
  return {
    product,
    variant,
    images: variant?.images ?? product.images,
    href: variant
      ? `/shop/${product.slug}?variant=${variant.slug}`
      : `/shop/${product.slug}`,
  };
}

/**
 * The sets, with only the pieces that exist (a set needs two). A set's
 * slug shares /shop/{slug} with the products, so it must not be one of
 * theirs: the build fails rather than hide either page.
 */
export const SETS: ProductSet[] = (MANIFEST.sets ?? []).flatMap((s) => {
  if (BY_SLUG.has(s.slug)) {
    throw new Error(`Shop: set "${s.slug}" has a product's slug`);
  }
  const color = s.variant?.trim() || undefined;
  const pieces = s.products.flatMap((slug) => {
    const p = BY_SLUG.get(slug);
    return p ? [toPiece(p, color)] : [];
  });
  return pieces.length >= 2
    ? [{ slug: s.slug, name: s.name, variant: color, pieces }]
    : [];
});

const SET_BY_SLUG = new Map(SETS.map((s) => [s.slug, s]));

export function productBySlug(slug: string): Product | undefined {
  return BY_SLUG.get(slug);
}

export function setBySlug(slug: string): ProductSet | undefined {
  return SET_BY_SLUG.get(slug);
}
