import Image from "next/image";
import Link from "next/link";
import { SHOP_STORE_URL } from "@/lib/app-links";
import type { Product, ProductImage } from "@/lib/shop-products";

/**
 * How many cards are in the first row at the widest layout (lg: 4 columns).
 * Their first image loads at once; on desktop the first row is on screen
 * when /shop opens. Everything else loads lazily, as it nears the screen.
 */
const FIRST_ROW = 4;

/** The rendered card width: 4 columns from lg, 3 from sm, else 2. */
const CARD_SIZES =
  "(min-width: 1152px) 270px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

/** What a card needs (kept small: the shop's filters send it to the browser). */
export type ShopCardData = {
  slug: string;
  name: string;
  category: string;
  /** The product's first image; [second] shows on hover. */
  first: ProductImage;
  second?: ProductImage;
  exclusive: boolean;
  /** Released for friends and family early access (on the store). */
  earlyAccess: boolean;
};

export function toCard(p: Product): ShopCardData {
  return {
    slug: p.slug,
    name: p.name,
    category: p.category,
    first: p.images[0],
    second: p.images[1],
    exclusive: p.exclusive,
    earlyAccess: p.earlyAccess,
  };
}

/**
 * One card: an image, and on hover a second one (when there is one). The
 * image and name link to its page, which has every image. A card says
 * Coming soon, or Early access for a piece released to friends and family,
 * which also gets a "Shop with access code" button to the store (under the
 * link: a link can't hold another). An exclusive (display only) also says
 * Exclusive.
 *
 * The swap is CSS only. Tailwind's hover variants apply only on devices
 * that can hover (@media (hover: hover)), so on a phone a tap just opens
 * the page and never leaves the card stuck on the second image.
 */
function ShopCard({ card: c, eager }: { card: ShopCardData; eager: boolean }) {
  return (
    <li>
      <Link
        href={`/shop/${c.slug}`}
        className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
      >
        <div className="relative aspect-square overflow-hidden rounded-xl border border-zinc-900 bg-zinc-950">
          <Image
            src={c.first.src}
            alt={c.first.alt}
            width={c.first.width}
            height={c.first.height}
            sizes={CARD_SIZES}
            loading={eager ? "eager" : "lazy"}
            className={`h-full w-full object-cover ${
              c.second ? "transition-opacity duration-300 group-hover:opacity-0" : ""
            }`}
          />

          {c.second ? (
            <Image
              src={c.second.src}
              // Shown only on hover; the page labels every image.
              alt=""
              width={c.second.width}
              height={c.second.height}
              sizes={CARD_SIZES}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          ) : null}

          <div className="absolute left-3 right-3 top-3 flex flex-wrap gap-1.5">
            {c.exclusive ? (
              // Black with a light edge: the mockups' backgrounds are white.
              <span className="rounded-full border border-white/40 bg-black px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                Exclusive
              </span>
            ) : null}
            <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide text-black">
              {c.earlyAccess ? "Early access" : "Coming soon"}
            </span>
          </div>
        </div>

        <h3 className="mt-3 font-bold transition group-hover:text-brand">
          {c.name}
        </h3>
      </Link>

      {c.earlyAccess ? (
        // The card's width; on a phone the label takes two even lines.
        <a
          href={SHOP_STORE_URL}
          aria-label={`Shop ${c.name} with access code`}
          className="mt-3 flex min-h-11 w-full items-center justify-center rounded-full bg-brand px-4 py-1.5 text-center text-sm leading-tight font-bold text-balance text-black transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Shop with access code
        </a>
      ) : null}
    </li>
  );
}

/** Product cards. [eager]: the first row loads at once (the top of the list). */
export default function ProductGrid({
  cards,
  eager = false,
}: {
  cards: ShopCardData[];
  eager?: boolean;
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
      {cards.map((c, i) => (
        <ShopCard key={c.slug} card={c} eager={eager && i < FIRST_ROW} />
      ))}
    </ul>
  );
}
