// The app's App Store page (the same link as functions/src/leadInvites.ts
// APP_STORE_URL). It works once the app is released; testers use TestFlight.
export const APP_STORE_URL = "https://apps.apple.com/app/id6760658066";

// The TestFlight join link, used on the site until the App Store release
// (it was config/app.storeUrl before 2026-11-20).
export const TESTFLIGHT_URL = "https://testflight.apple.com/join/dKUeEjT2";

// THE ONE LINE TO CHANGE ON LAUNCH DAY.
// false: every download button on the site sends people to TestFlight.
// true: they go to the App Store page.
// Flip it once the App Store build is approved AND released (manual release,
// so approval alone isn't enough: the page 404s until it's actually out).
export const APP_STORE_LIVE = false;

// The apparel store on Shopify, the site's only shop (since 2026-12-07).
// Opens in the same tab: the nav and footer Shop links point here, and
// /shop and everything under it redirect here (next.config.ts).
export const SHOP_STORE_URL = "https://shop.repflow.fitness";

/** Where a download button points. */
export const downloadUrl = () =>
  APP_STORE_LIVE ? APP_STORE_URL : TESTFLIGHT_URL;

/** What a download button says. */
export const downloadLabel = () =>
  APP_STORE_LIVE ? "Download on the App Store" : "Join the TestFlight beta";
