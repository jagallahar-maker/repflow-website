/**
 * Firebase Auth's authDomain for the website's sign-in.
 *
 * On www.repflow.fitness, sign-in runs on the site's own domain:
 * next.config.ts proxies /__/auth/* to the project's firebaseapp.com
 * handler, so Google's sign-in returns to a page on the same site as the
 * portal. Browsers that partition third-party storage (Safari on iPhone)
 * otherwise lose the sign-in state between www.repflow.fitness and
 * firebaseapp.com: "Unable to process request due to missing initial
 * state" (2026-12-08, a portal link opened from Gmail on an iPhone).
 * Firebase's "Best practices for using signInWithRedirect on browsers that
 * block third-party storage access", option 3 (reverse proxy). It covers
 * signInWithPopup too: the handler and the iframe become first-party.
 *
 * Everywhere else (localhost, Vercel previews) keeps the configured
 * firebaseapp.com domain: Google's sign-in client lists only
 * https://www.repflow.fitness/__/auth/handler (and firebaseapp.com's) as
 * redirect URIs, and only listed domains are authorized in Firebase Auth.
 */

/** Where /__/auth/* is proxied to (next.config.ts). */
export const FIREBASE_AUTH_HANDLER_ORIGIN = "https://repflow-2ca16.firebaseapp.com";

/** Hosts that serve /__/auth/* through the proxy and use themselves as authDomain. */
export const PROXIED_AUTH_HOSTS: readonly string[] = ["www.repflow.fitness"];

/**
 * @param hostname The page's hostname (window.location.hostname), or
 *   null on the server.
 * @param configured NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN (firebaseapp.com).
 */
export function authDomainFor(
  hostname: string | null | undefined,
  configured: string | undefined,
): string | undefined {
  const host = (hostname ?? "").toLowerCase();
  return PROXIED_AUTH_HOSTS.includes(host) ? host : configured;
}
