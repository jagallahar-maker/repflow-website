/**
 * Drop 01. Two pieces, in the order they appear on the homepage.
 *
 * Images are in public/drop/ and the two pieces are different shapes
 * (the tee is roughly square, the sweats are tall), so the panels size
 * the image by height and let it find its own width rather than forcing
 * a shared aspect ratio.
 *
 * `badge` is the pill above the name. Keep it short. It is per piece so
 * one can sell out without touching the component.
 */
export type DropPiece = {
  id: string;
  name: string;
  price: string;
  badge: string;
  front: string;
  back: string;
  /** Alt text for the back view; the front uses the name. */
  backAlt: string;
  href: string;
};

export const DROP_PIECES: DropPiece[] = [
  {
    id: "tee",
    name: "Nobody Cares Heavyweight Tee",
    price: "$35",
    badge: "Available now",
    front: "/drop/tee-front.png",
    back: "/drop/tee-back.png",
    backAlt: "Nobody Cares Heavyweight Tee, back",
    href: "https://shop.repflow.fitness/products/nobody-cares-heavyweight-tee",
  },
  {
    id: "sweats",
    name: "R Logo Wide Leg Sweatpants",
    price: "$45",
    badge: "Available now",
    front: "/drop/sweats-front.png",
    back: "/drop/sweats-back.png",
    backAlt: "R Logo Wide Leg Sweatpants, back",
    href: "https://shop.repflow.fitness/products/r-logo-wide-leg-sweatpants",
  },
];
