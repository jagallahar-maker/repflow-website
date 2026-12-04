import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import NotifyForm from "@/components/shop/NotifyForm";
import ProductGallery from "@/components/shop/ProductGallery";
import { PRODUCTS, productBySlug } from "@/lib/shop-products";

/*
 * One apparel product, at /shop/{manifest slug}: every image, the name, a
 * description when it has one, and the same email signup as /shop.
 * Nothing is for sale yet, so there's no price and no buy button.
 */

export const dynamicParams = false;

export async function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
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

export default async function ProductPage({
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
          <Link
            href="/shop"
            className="text-sm text-zinc-500 transition hover:text-brand"
          >
            <span aria-hidden="true">← </span>All apparel
          </Link>

          <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-12">
            <ProductGallery name={p.name} images={p.images} />

            <div>
              <span className="inline-block rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-black">
                Coming soon
              </span>
              <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
                {p.name}
              </h1>
              {p.description ? (
                <p className="mt-5 text-lg text-zinc-300">{p.description}</p>
              ) : null}

              <div className="mt-8">
                <NotifyForm />
              </div>

              <p className="mt-8 text-sm text-zinc-600">
                Mockups. The final piece may differ. Not for sale yet.
              </p>
            </div>
          </div>
        </div>
      </article>
    </main>
  );
}
