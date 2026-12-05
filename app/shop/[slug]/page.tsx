import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import NotifyForm from "@/components/shop/NotifyForm";
import ProductGallery from "@/components/shop/ProductGallery";
import ProductImages, {
  ProductImagesFromAddress,
} from "@/components/shop/ProductImages";
import {
  ALL_PRODUCTS,
  SETS,
  productBySlug,
  setBySlug,
  type Product,
  type ProductSet,
} from "@/lib/shop-products";

/*
 * /shop/{slug}: one apparel product (every image, color buttons when it
 * has variants, its description; ?variant=white-r opens it on that color)
 * or one set (every piece's images together, in the set's color when it
 * has one, each linking to its own page on that color). Products and sets
 * share the path; lib/shop-products.ts refuses a set slug that is a
 * product's. Nothing is for sale yet, so there's no price and no buy
 * button. The color is in the address only: it's the same page, so it
 * keeps the product's canonical URL.
 */

export const dynamicParams = false;

export async function generateStaticParams() {
  return [...ALL_PRODUCTS, ...SETS].map((x) => ({ slug: x.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (p) {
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
  const s = setBySlug(slug);
  if (s) {
    return {
      title: s.name,
      description: `${s.name}. ${pieceList(s)}${s.variant ? `, in ${s.variant}` : ""}, from Repflow apparel. Coming soon: leave your email to hear when it drops.`,
      alternates: { canonical: `/shop/${s.slug}` },
    };
  }
  return {};
}

/** "The A and the B" / "The A, the B and the C". */
function pieceList(s: ProductSet): string {
  const names = s.pieces.map((x, i) => `${i === 0 ? "The" : "the"} ${x.product.name}`);
  return names.length < 2
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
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

function BackLink() {
  return (
    <Link href="/shop" className="text-sm text-zinc-500 transition hover:text-brand">
      <span aria-hidden="true">← </span>All apparel
    </Link>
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

function ProductView({ product: p }: { product: Product }) {
  return (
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
      </div>
    </div>
  );
}

function SetView({ set: s }: { set: ProductSet }) {
  return (
    <>
      <div className="mt-6 max-w-2xl">
        <ComingSoon />
        <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
          {s.name}
        </h1>
        <p className="mt-5 text-lg text-zinc-300">
          {s.pieces.length} pieces{s.variant ? ` in ${s.variant}` : ""}, made
          to go together. Each one is coming soon on its own too.
        </p>
        <div className="mt-8">
          <NotifyForm />
        </div>
      </div>

      <ul className="mt-14 grid gap-14 lg:grid-cols-2 lg:gap-12">
        {s.pieces.map(({ product: p, variant, images, href }, i) => (
          <li key={p.slug}>
            <h2 className="text-2xl font-black tracking-tight">
              <Link href={href} className="transition hover:text-brand">
                {p.name}
              </Link>
            </h2>
            <div className="mt-4">
              {/* The set's color: that color only, no buttons (its page has
                  them). The first row (two from lg) loads at once. */}
              {variant ? (
                <ProductGallery
                  name={`${p.name}, ${variant.name}`}
                  images={images}
                  eager={i < 2}
                />
              ) : (
                <ProductImages product={p} eager={i < 2} />
              )}
            </div>
            <Link
              href={href}
              className="mt-4 inline-block text-sm font-semibold text-zinc-300 transition hover:text-brand"
            >
              See the {p.name}
              {variant ? ` in ${variant.name}` : ""}
              <span aria-hidden="true"> →</span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-14 text-sm text-zinc-600">
        Mockups. The final pieces may differ. Not for sale yet.
      </p>
    </>
  );
}

export default async function ShopItemPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = productBySlug(slug);
  const set = product ? undefined : setBySlug(slug);
  if (!product && !set) notFound();

  return (
    <main className="bg-black text-white">
      <article className="px-6 pt-10 pb-24 sm:pt-14">
        <div className="mx-auto max-w-6xl">
          <BackLink />
          {product ? <ProductView product={product} /> : null}
          {set ? <SetView set={set} /> : null}
        </div>
      </article>
    </main>
  );
}
