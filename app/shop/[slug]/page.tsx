import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CompleteTheSet, { type SetCards } from "@/components/shop/CompleteTheSet";
import NotifyForm from "@/components/shop/NotifyForm";
import { ProductImagesFromAddress } from "@/components/shop/ProductImages";
import {
  ALL_PRODUCTS,
  productBySlug,
  setsWith,
  type Product,
  type ProductVariant,
} from "@/lib/shop-products";
import type { VariantKey } from "@/lib/shop-variants";

/*
 * /shop/{slug}: one apparel product: every image, the variant buttons
 * (style and color, or by name), its description, and "Complete the set"
 * when it's in a set. ?style=white-r&color=pink opens it on that variant;
 * that's the same page, so it keeps the product's canonical URL. Sets have
 * no pages any more: the old ones redirect to /shop (next.config.ts).
 * Nothing is for sale yet, so there's no price and no buy button.
 */

export const dynamicParams = false;

export async function generateStaticParams() {
  return ALL_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) return {};
  return {
    title: p.name,
    description: [
      p.description,
      `${p.name}, from Repflow apparel. Coming soon: leave your email to hear when it drops.`,
    ]
      .filter(Boolean)
      .join(" "),
    alternates: { canonical: `/shop/${p.slug}` },
  };
}

/** Coming soon, and Exclusive for a display-only exclusive. */
function ComingSoon({ exclusive = false }: { exclusive?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {exclusive ? (
        <span className="inline-block rounded-full border border-white/40 bg-black px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
          Exclusive
        </span>
      ) : null}
      <span className="inline-block rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-black">
        Coming soon
      </span>
    </div>
  );
}

/** A product's description, and its extra line (a link) when it has one. */
function Description({ product: p }: { product: Product }) {
  return (
    <>
      {p.description ? (
        <p className="mt-5 text-lg text-zinc-300">{p.description}</p>
      ) : null}
      {p.note ? (
        <p className="mt-3 text-sm text-zinc-400">
          <a
            href={p.note.href}
            className="font-semibold text-zinc-200 underline decoration-zinc-600 underline-offset-4 transition hover:text-brand hover:decoration-brand"
          >
            {p.note.text}
          </a>
        </p>
      ) : null}
    </>
  );
}

/** A variant without its images (what the browser needs to match it). */
function keyOf(v: ProductVariant): VariantKey {
  return {
    name: v.name,
    slug: v.slug,
    style: v.style,
    styleSlug: v.styleSlug,
    color: v.color,
    colorSlug: v.colorSlug,
  };
}

/** The sets this product is in, each with its other pieces as small cards. */
function setCardsFor(p: Product): SetCards[] {
  return setsWith(p.slug).map((s) => ({
    slug: s.slug,
    name: s.name,
    pieces: s.products
      .filter((x) => x.slug !== p.slug)
      .map((x) => ({
        slug: x.slug,
        name: x.name,
        image: x.images[0],
        variants: x.variants.map((v) => ({ ...keyOf(v), image: v.images[0] })),
      })),
  }));
}

export default async function ShopItemPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) notFound();

  return (
    <main className="bg-black text-white">
      <article className="px-6 pt-10 pb-24 sm:pt-14">
        <div className="mx-auto max-w-6xl">
          <Link href="/shop" className="text-sm text-zinc-500 transition hover:text-brand">
            <span aria-hidden="true">← </span>All apparel
          </Link>

          <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-12">
            <ProductImagesFromAddress product={p} />

            <div>
              <ComingSoon exclusive={p.exclusive} />
              <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
                {p.name}
              </h1>
              <Description product={p} />

              <div className="mt-8">
                <NotifyForm />
              </div>

              <p className="mt-8 text-sm text-zinc-600">
                Mockups. The final piece may differ. Not for sale yet.
              </p>

              {/* Under the details: the other pieces of its sets, in the
                  variant on screen. */}
              <CompleteTheSet sets={setCardsFor(p)} variants={p.variants.map(keyOf)} />
            </div>
          </div>
        </div>
      </article>
    </main>
  );
}
