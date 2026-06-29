import localFont from "next/font/local";

// Self-hosted copies of the Google Fonts the public surfaces are designed
// around. Serving them via `next/font/local` keeps the original look while
// avoiding the build-time network fetch that `next/font/google` performs —
// that fetch is what broke the Docker image build.

/** Body / UI sans — Plus Jakarta Sans (variable). */
export const appSansFont = localFont({
  src: "../app/fonts/PlusJakartaSans.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "400 800",
});

/** Heavy display face for hero headlines — Unbounded (variable). */
export const displayFont = localFont({
  src: "../app/fonts/Unbounded.woff2",
  display: "swap",
  preload: true,
  weight: "600 800",
});

/** Italic serif accent / eyebrow — Fraunces (variable). */
export const accentFont = localFont({
  src: [
    {
      path: "../app/fonts/Fraunces.woff2",
      style: "normal",
      weight: "600 700",
    },
    {
      path: "../app/fonts/Fraunces-Italic.woff2",
      style: "italic",
      weight: "600 700",
    },
  ],
  display: "swap",
});

/** Condensed impact face for chips / tags — Anton. */
export const condensedFont = localFont({
  src: "../app/fonts/Anton.woff2",
  display: "swap",
  weight: "400",
});

/** Tall condensed face for the fulfillment tabs — Bebas Neue. */
export const tabFont = localFont({
  src: "../app/fonts/BebasNeue.woff2",
  display: "swap",
  weight: "400",
});
