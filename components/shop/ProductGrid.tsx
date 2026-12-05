import Image from "next/image";
import Link from "next/link";
import type { Product, ProductImage, ProductSet } from "@/lib/shop-products";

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
 * One card: an image, and on hover a second one (when there is one). The
 * whole card links to its page, which has every image. Every card says
 * Coming soon; an exclusive (display only) also says Exclusive.
 *
 * The swap is CSS only. Tailwind's hover variants apply only on devices
 * that can hover (@media (hover: hover)), so on a phone a tap just opens
 * the page and never leaves the card stuck on the second image.
 */
function ShopCard({
  href,
  name,
  first,
  second,
  eager,
  subline,
  exclusive = false,
}: {
  href: string;
  name: string;
  first: ProductImage;
  second?: ProductImage;
  eager: boolean;
  subline?: string;
  exclusive?: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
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
              // Shown only on hover; the page labels every image.
              alt=""
              width={second.width}
              height={second.height}
              sizes={CARD_SIZES}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          ) : null}

          <div className="absolute left-3 right-3 top-3 flex flex-wrap gap-1.5">
            {exclusive ? (
              // Black with a light edge: the mockups' backgrounds are white.
              <span className="rounded-full border border-white/40 bg-black px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                Exclusive
              </span>
            ) : null}
            <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-black">
              Coming soon
            </span>
          </div>
        </div>

        <h3 className="mt-3 font-bold transition group-hover:text-brand">
          {name}
        </h3>
        {subline ? (
          <p className="mt-0.5 text-sm text-zinc-500">{subline}</p>
        ) : null}
      </Link>
    </li>
  );
}

const GRID = "grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4";

/**
 * Products. A product with color variants shows its first one (the
 * product page has buttons for the others). [eager]: the first row loads
 * at once (the section at the top of /shop).
 */
export default function ProductGrid({
  products,
  eager = false,
}: {
  products: Product[];
  eager?: boolean;
}) {
  return (
    <ul className={GRID}>
      {products.map((p, i) => (
        <ShopCard
          key={p.slug}
          href={`/shop/${p.slug}`}
          name={p.name}
          first={p.images[0]}
          second={p.images[1]}
          eager={eager && i < FIRST_ROW}
          exclusive={p.exclusive}
        />
      ))}
    </ul>
  );
}

/**
 * Every set: its first piece, and on hover its second, in the set's color
 * when it has one.
 */
export function SetGrid({
  sets,
  eager = false,
}: {
  sets: ProductSet[];
  eager?: boolean;
}) {
  return (
    <ul className={GRID}>
      {sets.map((s, i) => (
        <ShopCard
          key={s.slug}
          href={`/shop/${s.slug}`}
          name={s.name}
          first={s.pieces[0].images[0]}
          second={s.pieces[1]?.images[0]}
          eager={eager && i < FIRST_ROW}
          subline={`Set of ${s.pieces.length}`}
        />
      ))}
    </ul>
  );
}
