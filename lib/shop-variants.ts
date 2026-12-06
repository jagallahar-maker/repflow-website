/**
 * Picking a product's variant: by style and color, or by name.
 *
 * Pure, and with no manifest import, so the product page's client code can
 * use it without carrying the whole line. lib/shop-products.ts builds the
 * variants; this file decides which one the page shows.
 *
 * A manifest variant has a name and images, and optionally a style ("White
 * R", "Lime Shadow") and a color ("Pink", with its "hex" for the swatch).
 * When any variant has either, the page has a Style row of text buttons
 * (when there are 2+ styles) and a Color row of round swatches (when there
 * are 2+ colors) that lists only the selected style's colors. Variants
 * with only a name get one row of text buttons by name.
 *
 * The selection lives in the address: ?style=white-r&color=pink, or
 * ?variant=white-r for variants with only a name. The first variant is the
 * default. A style or color the product doesn't have falls back: an
 * unknown style to the first variant's, a color the style doesn't come in
 * to that style's first color. An old ?variant=white-r link (when Lime R /
 * White R were variants by name) still opens that style.
 */

/** A variant without its images: what the buttons and links need. */
export type VariantKey = {
  name: string;
  /** optionSlug(name): ?variant= for variants with only a name. */
  slug: string;
  style?: string;
  styleSlug?: string;
  color?: string;
  colorSlug?: string;
  /** The color's swatch, "#1f2c45" (only with a color). */
  hex?: string;
};

/** One button: its label, its value in the address, and a color's swatch. */
export type VariantOption = { name: string; slug: string; hex?: string };

/** What the address asks for (each null when it isn't there). */
export type VariantQuery = {
  style?: string | null;
  color?: string | null;
  variant?: string | null;
};

/** "White R" → "white-r", "Black / Lime R" → "black-lime-r". */
export function optionSlug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Whether the variants are picked by style and color (else by name). */
export function byOptions(vs: VariantKey[]): boolean {
  return vs.some((v) => v.styleSlug || v.colorSlug);
}

function distinct(pairs: (VariantOption | undefined)[]): VariantOption[] {
  const seen = new Set<string>();
  const out: VariantOption[] = [];
  for (const p of pairs) {
    if (p && !seen.has(p.slug)) {
      seen.add(p.slug);
      out.push(p);
    }
  }
  return out;
}

function styleOf(v: VariantKey): VariantOption | undefined {
  return v.style && v.styleSlug ? { name: v.style, slug: v.styleSlug } : undefined;
}

function colorOf(v: VariantKey): VariantOption | undefined {
  return v.color && v.colorSlug
    ? { name: v.color, slug: v.colorSlug, hex: v.hex }
    : undefined;
}

/** Every style, in the manifest's order. */
export function styleOptions(vs: VariantKey[]): VariantOption[] {
  return distinct(vs.map(styleOf));
}

/** Every color of the product, in the manifest's order. */
export function allColors(vs: VariantKey[]): VariantOption[] {
  return distinct(vs.map(colorOf));
}

/** The colors that exist in a style (all of them when there are no styles). */
export function colorOptions(vs: VariantKey[], styleSlug?: string): VariantOption[] {
  const styled = vs.some((v) => v.styleSlug);
  return distinct(
    vs.filter((v) => !styled || v.styleSlug === styleSlug).map(colorOf),
  );
}

/** The index of the variant the address asks for (see the file comment). */
export function pickIndex(vs: VariantKey[], q: VariantQuery): number {
  if (vs.length === 0) return 0;
  if (!byOptions(vs)) {
    return Math.max(0, vs.findIndex((v) => v.slug === q.variant));
  }

  let style = q.style ?? undefined;
  let color = q.color ?? undefined;
  const legacy = q.variant ?? undefined;
  if (legacy && !style && !color) {
    if (vs.some((v) => v.styleSlug === legacy)) style = legacy;
    else if (vs.some((v) => v.colorSlug === legacy)) color = legacy;
    else {
      const i = vs.findIndex((v) => v.slug === legacy);
      if (i >= 0) return i;
    }
  }

  let pool = vs.map((_, i) => i);
  if (vs.some((v) => v.styleSlug)) {
    const want = vs.some((v) => v.styleSlug === style) ? style : vs[0].styleSlug;
    pool = pool.filter((i) => vs[i].styleSlug === want);
  }
  return pool.find((i) => vs[i].colorSlug === color) ?? pool[0] ?? 0;
}

/** A variant's place in the address: style and color, or its name. */
export function queryOf(v: VariantKey, vs: VariantKey[]): Record<string, string> {
  if (!byOptions(vs)) return { variant: v.slug };
  const q: Record<string, string> = {};
  if (v.styleSlug) q.style = v.styleSlug;
  if (v.colorSlug) q.color = v.colorSlug;
  return q;
}

/** "?style=white-r&color=pink", or "" for none. */
export function queryString(q: Record<string, string>): string {
  const s = new URLSearchParams(q).toString();
  return s ? `?${s}` : "";
}

/**
 * For "Complete the set": the piece's variant that matches the one shown,
 * and the query that opens its page on it. Same style and color first,
 * then the same style (the query carries the style only, so its page
 * opens on that style's first color), else none: the piece's default and
 * a plain link.
 */
export function matchFor(
  target: VariantKey[],
  current: VariantKey | undefined,
): { index: number; query: string } {
  const none = { index: -1, query: "" };
  if (!current || (!current.styleSlug && !current.colorSlug)) return none;
  // One variant: the right image, but its page has no choice to carry.
  const carry = target.length > 1;

  const exact = target.findIndex(
    (v) => v.styleSlug === current.styleSlug && v.colorSlug === current.colorSlug,
  );
  if (exact >= 0) {
    return {
      index: exact,
      query: carry ? queryString(queryOf(target[exact], target)) : "",
    };
  }
  if (current.styleSlug) {
    const styled = target.findIndex((v) => v.styleSlug === current.styleSlug);
    if (styled >= 0) {
      return {
        index: styled,
        query: carry ? queryString({ style: current.styleSlug }) : "",
      };
    }
  }
  return none;
}
