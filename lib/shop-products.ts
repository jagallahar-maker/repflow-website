import manifest from "@/public/shop/manifest.json";
import { optionSlug, type VariantKey } from "@/lib/shop-variants";

/**
 * The Repflow apparel line.
 *
 * public/shop/ holds the store/ folder of the Tapstitch mockups: one folder
 * per product (public/shop/{slug}/{file}) with only the images
 * manifest.json names, and manifest.json itself:
 *   products: slug, name, category, images (display order), and optionally
 *     a description, exclusive, and variants: {name, images, color?, hex?,
 *     style?} (e.g. color "Pink" with hex "#f3b8cc", style "White R"). The product page picks
 *     a variant by style and color (lib/shop-variants.ts); variants with
 *     only a name get one row of buttons by name. The first variant is the
 *     default, and the card's.
 *   sets: slug, name, products (slugs): pieces that go together. They have
 *     no page of their own: each piece's page shows "Complete the set"
 *     with the others. The old set pages redirect to /shop
 *     (next.config.ts).
 * The names, images, their order, variants and descriptions come from the
 * manifest: its name is the one used everywhere (cards, pages, titles,
 * "Complete the set", alt text; Justin, 2026-12-06). This file adds only
 * what it doesn't have: the order of the products and extra lines.
 *
 * Exclusives (the manifest's "exclusive": true, e.g. the holiday Frosted R
 * pieces) are display only: their own section at the top of /shop with an
 * "Exclusive" badge, Coming soon like everything else, and their own page.
 * They are never part of the line: PRODUCTS leaves them out, so anything
 * that counts the line or will sell it (the email signup, a future "Shop
 * all" or add to cart) starts from PRODUCTS and checks isSellable().
 *
 * Drop 01 (AVAILABLE_NOW below): the pieces on sale on the store
 * (shop.repflow.fitness). Their card says "Available now" in place of
 * Coming soon and links straight to the piece on the store; their page
 * stays here (for search engines) with a "Shop now" button to the same
 * store page. /shop lists them first.
 *
 * To update the line: copy the new store/ folder's manifest.json and the
 * images it names into public/shop/. A product in the manifest but not in
 * LINE still shows, at the end of its category, under its manifest name.
 * A product in LINE but not in the manifest doesn't show (there are no
 * images for it).
 *
 * No prices here on purpose. Nothing is sold on this site (Drop 01 is
 * sold on the store), and a price in the data is a price that leaks onto
 * the page by accident.
 */

type ManifestVariant = {
  name: string;
  images: string[];
  color?: string;
  /** The color's swatch, "#1f2c45". */
  hex?: string;
  style?: string;
};

type ManifestProduct = {
  slug: string;
  name: string;
  category: string;
  images: string[];
  description?: string;
  variants?: ManifestVariant[];
  exclusive?: boolean;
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

export type ProductVariant = VariantKey & {
  images: ProductImage[];
};

export type Product = {
  /** The manifest slug; also the page's URL, /shop/{slug}. */
  slug: string;
  name: string;
  /** The manifest's category ("tees", "kids"...): the shop's filters. */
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
   * Every variant, or none. The page has buttons only where there's a
   * choice (lib/shop-variants.ts); one variant's images are the product's.
   */
  variants: ProductVariant[];
  /**
   * Display only (the manifest's "exclusive": true): shown in Exclusives,
   * never counted or sold. See isSellable.
   */
  exclusive: boolean;
  /**
   * Drop 01 (AVAILABLE_NOW): the piece's page on the store. None = Coming
   * soon.
   */
  storeUrl?: string;
};

/** Pieces that go together; shown as "Complete the set" on each piece's page. */
export type ProductSet = {
  slug: string;
  name: string;
  /** In the manifest's order (at least two). */
  products: Product[];
};

/** A filter on /shop: a manifest category and its label. */
export type ShopCategory = { slug: string; label: string };

/**
 * The filters' order and labels (Justin, 2026-12-05). A category the
 * manifest adds that isn't here goes after the known ones, before
 * Exclusives, labeled from its slug.
 */
const CATEGORY_ORDER: ShopCategory[] = [
  { slug: "tees", label: "Tees" },
  { slug: "tanks", label: "Tanks" },
  { slug: "hoodies", label: "Hoodies" },
  { slug: "bottoms", label: "Bottoms" },
  { slug: "women", label: "Women" },
  { slug: "kids", label: "Kids" },
  { slug: "headwear", label: "Headwear" },
  { slug: "accessories", label: "Accessories" },
  { slug: "exclusive", label: "Exclusives" },
];

/**
 * Every mockup is a 1400px square JPEG (checked 2026-12-06: all 411). If a
 * new batch comes in another size, give each image its own size here.
 */
const IMAGE_SIZE = 1400;

/**
 * A fingerprint of every file in public/shop/, worked out by next.config.ts
 * at build time. Each image's address ends in ?v={it}, so a mockup redrawn
 * under its old file name gets a new address and no cache (the image
 * optimizer's, Vercel's or a browser's) can show the old one.
 * next.config.ts's images.localPatterns allows exactly this query.
 */
const IMAGE_VERSION = process.env.SHOP_IMAGE_VERSION;
if (!IMAGE_VERSION) {
  throw new Error("SHOP_IMAGE_VERSION is missing: next.config.ts sets it.");
}

/**
 * On sale on the store (Drop 01, Justin, 2026-12-06; tee-start and
 * hoodie-lock-in added the same day, the first six's links renamed the
 * same day): each piece and its product page there. Everything else stays
 * Coming soon. A slug here that isn't in the manifest, is an exclusive
 * (display only), or a link that isn't a product on the store fails the
 * build.
 */
const AVAILABLE_NOW: Record<string, string> = {
  "tee-strength":
    "https://shop.repflow.fitness/products/strength-heavyweight-tee",
  "tee-nobody-cares":
    "https://shop.repflow.fitness/products/nobody-cares-heavyweight-tee",
  "tank-crewneck-r": "https://shop.repflow.fitness/products/r-logo-crewneck-tank",
  "hoodie-heavyweight-repflow-training":
    "https://shop.repflow.fitness/products/repflow-training-heavyweight-hoodie",
  "cropped-hoodie-nobody-cares":
    "https://shop.repflow.fitness/products/nobody-cares-cropped-hoodie",
  "wide-leg-sweats-women-r":
    "https://shop.repflow.fitness/products/womens-wide-leg-sweats",
  "tee-start": "https://shop.repflow.fitness/products/start-heavyweight-tee",
  "hoodie-lock-in":
    "https://shop.repflow.fitness/products/lock-in-heavyweight-hoodie",
};

/**
 * The order within each category (the categories' order is above). Names
 * always come from the manifest. A description here is used only when the
 * manifest has none.
 */
const LINE: {
  slug: string;
  description?: string;
  note?: { text: string; href: string };
}[] = [
  // Tees
  { slug: "tee-nobody-cares" },
  { slug: "tee-dad-bod" },
  { slug: "tee-strength" },
  { slug: "tee-resilient" },
  { slug: "tee-growth" },
  { slug: "tee-results" },
  { slug: "tee-progress" },
  { slug: "tee-run" },
  { slug: "tee-only-competing" },
  { slug: "tee-echo-stack" },
  { slug: "tee-rir-0" },
  { slug: "tee-heavy-flow" },
  { slug: "tee-heavy-flow-pump-cover" },
  { slug: "tee-lifting-division-pump-cover" },
  { slug: "performance-tee-run" },
  { slug: "performance-tee-r" },
  { slug: "polo-quarter-zip-r" },
  // Tanks
  { slug: "muscle-tank-repflow-training" },
  { slug: "tank-grind" },
  { slug: "tank-strength" },
  { slug: "tank-resilient" },
  { slug: "tank-growth" },
  { slug: "tank-results" },
  { slug: "tank-progress" },
  { slug: "tank-run" },
  { slug: "tank-crewneck-r" },
  { slug: "tank-boxy-french-terry-r" },
  { slug: "tank-est-2026" },
  {
    slug: "tank-17-7",
    note: { text: "Veterans Crisis Line: call 988, press 1", href: "tel:988" },
  },
  // Hoodies
  { slug: "hoodie-heavyweight-repflow-training" },
  { slug: "hoodie-performance-repflow-training" },
  { slug: "quarter-zip-r" },
  { slug: "jacket-soft-hooded-r" },
  // Bottoms
  { slug: "sweats-r" },
  { slug: "shorts-2in1-r" },
  { slug: "shorts-training-r" },
  // Women
  { slug: "leggings-r" },
  { slug: "leggings-lycra-r" },
  { slug: "biker-shorts-r" },
  { slug: "sports-bra-strappy" },
  { slug: "sports-bra-crossover" },
  { slug: "halter-tank-r" },
  { slug: "v-neck-tank-repflow-training" },
  { slug: "tank-baddie-paneling" },
  { slug: "tee-baddie-cropped" },
  { slug: "crop-long-sleeve-repflow-training" },
  { slug: "yoga-jacket-r" },
  { slug: "crop-jacket-r" },
  { slug: "yoga-shrug-r" },
  { slug: "open-front-shrug-r" },
  { slug: "cropped-hoodie-nobody-cares" },
  { slug: "wide-leg-sweats-women-r" },
  { slug: "straight-leg-sweats-women-r" },
  // Kids
  { slug: "kids-crewneck-slime-r" },
  { slug: "kids-coach-jacket" },
  { slug: "kids-track-pants" },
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
 * "left front", and "leggings-r-03-white-r-black-back.jpg" (style White R,
 * color Black) is "back". A trailing number ("front-2") is dropped.
 */
function viewOf(slug: string, file: string, v?: ManifestVariant): string {
  let rest = file
    .replace(/\.[a-z]+$/i, "")
    .slice(slug.length)
    .replace(/^-\d+-/, "")
    .replace(/-\d+$/, "");
  for (const part of [v?.style, v?.color, v?.name]) {
    const s = part ? optionSlug(part) : "";
    if (s && rest.startsWith(`${s}-`)) rest = rest.slice(s.length + 1);
  }
  return rest.split("-").filter(Boolean).join(" ");
}

function image(
  slug: string,
  name: string,
  file: string,
  v?: ManifestVariant,
): ProductImage {
  // "R Logo High-Waisted Leggings, Black, White R, back".
  const label = v ? (v.color || v.style ? [v.color, v.style] : [v.name]) : [];
  return {
    src: `/shop/${slug}/${file}?v=${IMAGE_VERSION}`,
    alt: [name, ...label, viewOf(slug, file, v)].filter(Boolean).join(", "),
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
  };
}

function toProduct(
  entry: ManifestProduct,
  extra?: (typeof LINE)[number],
): Product {
  const name = entry.name;
  const variants: ProductVariant[] = (entry.variants ?? [])
    .filter((v) => v.images.length > 0)
    .map((v) => {
      const style = v.style?.trim() || undefined;
      const color = v.color?.trim() || undefined;
      // Only a real 6-digit hex reaches a style attribute.
      const hex = color && /^#[0-9a-f]{6}$/i.test(v.hex?.trim() ?? "")
        ? v.hex!.trim().toLowerCase()
        : undefined;
      return {
        name: v.name,
        slug: optionSlug(v.name),
        style,
        styleSlug: style ? optionSlug(style) : undefined,
        color,
        colorSlug: color ? optionSlug(color) : undefined,
        hex,
        images: v.images.map((f) => image(entry.slug, name, f, v)),
      };
    });
  return {
    slug: entry.slug,
    name,
    category: entry.category,
    description: entry.description?.trim() || extra?.description,
    note: extra?.note,
    images:
      variants.length > 0
        ? variants[0].images
        : entry.images.map((f) => image(entry.slug, name, f)),
    variants,
    exclusive: entry.exclusive === true,
    storeUrl: AVAILABLE_NOW[entry.slug],
  };
}

const MANIFEST = manifest as Manifest;
const ENTRIES = MANIFEST.products.filter((e) => e.images.length > 0);
const BY_MANIFEST_SLUG = new Map(ENTRIES.map((e) => [e.slug, e]));
const LISTED = new Set(LINE.map((l) => l.slug));

/** The filters, in order: the known ones, then any new category, Exclusives last. */
export const CATEGORIES: ShopCategory[] = (() => {
  const used = new Set(ENTRIES.map((e) => e.category));
  const known = new Set(CATEGORY_ORDER.map((c) => c.slug));
  const added = [...used]
    .filter((c) => !known.has(c))
    .map((c) => ({ slug: c, label: c.charAt(0).toUpperCase() + c.slice(1) }));
  const last = CATEGORY_ORDER[CATEGORY_ORDER.length - 1];
  return [...CATEGORY_ORDER.slice(0, -1), ...added, last].filter((c) =>
    used.has(c.slug),
  );
})();

const RANK = new Map(CATEGORIES.map((c, i) => [c.slug, i]));

const ALL: Product[] = [
  ...LINE.flatMap((l) => {
    const entry = BY_MANIFEST_SLUG.get(l.slug);
    return entry ? [toProduct(entry, l)] : [];
  }),
  ...ENTRIES.filter((e) => !LISTED.has(e.slug)).map((e) => toProduct(e)),
]
  // By category; LINE's order within one (sort is stable).
  .sort((a, b) => (RANK.get(a.category) ?? 0) - (RANK.get(b.category) ?? 0));

// The old set pages (/shop/set-…) and /shop/sets/… redirect to /shop
// (next.config.ts), so no product may live there.
for (const p of ALL) {
  if (p.slug === "sets" || p.slug.startsWith("set-")) {
    throw new Error(`Shop: product "${p.slug}" is under the set redirect`);
  }
  if (p.storeUrl && p.exclusive) {
    throw new Error(`Shop: "${p.slug}" is an exclusive (display only), not on sale`);
  }
}
// A typo in AVAILABLE_NOW would quietly leave a piece on Coming soon, or
// send people somewhere that isn't the piece on the store.
for (const [slug, url] of Object.entries(AVAILABLE_NOW)) {
  if (!ALL.some((p) => p.slug === slug)) {
    throw new Error(`Shop: available "${slug}" isn't in the manifest`);
  }
  if (!/^https:\/\/shop\.repflow\.fitness\/products\/[a-z0-9-]+$/.test(url)) {
    throw new Error(`Shop: "${slug}" links to ${url}, not a product on the store`);
  }
}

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

/** The sets, with only the pieces that exist (a set needs two). */
export const SETS: ProductSet[] = (MANIFEST.sets ?? []).flatMap((s) => {
  const products = s.products.flatMap((slug) => {
    const p = BY_SLUG.get(slug);
    return p ? [p] : [];
  });
  return products.length >= 2 ? [{ slug: s.slug, name: s.name, products }] : [];
});

export function productBySlug(slug: string): Product | undefined {
  return BY_SLUG.get(slug);
}

/** The sets a product is in ("Complete the set" on its page). */
export function setsWith(slug: string): ProductSet[] {
  return SETS.filter((s) => s.products.some((p) => p.slug === slug));
}
