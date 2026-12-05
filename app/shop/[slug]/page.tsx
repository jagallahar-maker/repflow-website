import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import NotifyForm from "@/components/shop/NotifyForm";
import ProductImages from "@/components/shop/ProductImages";
import {
  PRODUCTS,
  SETS,
  productBySlug,
  setBySlug,
  type Product,
  type ProductSet,
} from "@/lib/shop-products";

/*
 * /shop/{slug}: one apparel product (every image, color buttons when it
 * has variants, its description) or one set (every piece's images
 * together, each linking to its own page). Products and sets share the
 * path; lib/shop-products.ts refuses a set slug that is a product's.
 * Nothing is for sale yet, so there's no price and no buy button.
 */

export const dynamicParams = false;

export async function generateStaticParams() {
  return [...PRODUCTS, ...SETS].map((x) => ({ slug: x.slug }));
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
      description: `${s.name}: ${pieceList(s)}, from Repflow apparel. Coming soon: leave your email to hear when it drops.`,
      alternates: { canonical: `/shop/${s.slug}` },
    };
  }
  return {};
}

/** "the A and the B" / "the A, the B and the C". */
function pieceList(s: ProductSet): string {
  const names = s.products.map((p) => `the ${p.name}`);
  return names.length < 2
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function ComingSoon() {
  return (
    <span className="inline-block rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-black">
      Coming soon
    </span>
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
      <ProductImages product={p} />

      <div>
        <ComingSoon />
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
          {s.products.length} pieces, made to go together. Each one is
          coming soon on its own too.
        </p>
        <div className="mt-8">
          <NotifyForm />
        </div>
      </div>

      <ul className="mt-14 grid gap-14 lg:grid-cols-2 lg:gap-12">
        {s.products.map((p) => (
          <li key={p.slug}>
            <h2 className="text-2xl font-black tracking-tight">
              <Link href={`/shop/${p.slug}`} className="transition hover:text-brand">
                {p.name}
              </Link>
            </h2>
            <div className="mt-4">
              <ProductImages product={p} />
            </div>
            <Link
              href={`/shop/${p.slug}`}
              className="mt-4 inline-block text-sm font-semibold text-zinc-300 transition hover:text-brand"
            >
              See the {p.name}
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
