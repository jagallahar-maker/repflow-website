import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/shop-products";

/**
 * How many cards are in the first row at the widest layout (lg: 4 columns).
 * Their first image loads at once; on desktop the first row is on screen
 * when /shop opens. Everything else loads lazily, as it nears the screen.
 */
const FIRST_ROW = 4;

/** The rendered card width: 4 columns from lg, 3 from sm, else 2. */
const CARD_SIZES =
  "(min-width: 1152px) 270px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

/**
 * One card: image 01, and on hover image 02 (when there is one). The whole
 * card links to the product's page, which has every image.
 *
 * The swap is CSS only. Tailwind's hover variants apply only on devices
 * that can hover (@media (hover: hover)), so on a phone a tap just opens
 * the product and never leaves the card stuck on image 02.
 */
function Card({ product, eager }: { product: Product; eager: boolean }) {
  const [first, second] = product.images;

  return (
    <li>
      <Link
        href={`/shop/${product.slug}`}
        className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
      >
        <div className="relative aspect-square overflow-hidden rounded-xl border border-zinc-900 bg-zinc-950">
          <Image
            src={first.src}
            alt={first.alt}
            width={first.width}
            height={first.height}
            sizes={CARD_SIZES}
            loading={eager ? "eager" : "lazy"}
            className={`h-full w-full object-cover ${
              second ? "transition-opacity duration-300 group-hover:opacity-0" : ""
            }`}
          />

          {second ? (
            <Image
              src={second.src}
              // Shown only on hover; the product page labels every image.
              alt=""
              width={second.width}
              height={second.height}
              sizes={CARD_SIZES}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          ) : null}

          <span className="absolute left-3 top-3 rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-black">
            Coming soon
          </span>
        </div>

        <h2 className="mt-3 font-bold transition group-hover:text-brand">
          {product.name}
        </h2>
      </Link>
    </li>
  );
}

export default function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => (
        <Card key={p.slug} product={p} eager={i < FIRST_ROW} />
      ))}
    </ul>
  );
}
