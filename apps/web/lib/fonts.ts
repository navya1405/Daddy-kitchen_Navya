import localFont from "next/font/local";

export const appSansFont = localFont({
  src: "../app/fonts/GeistVF.woff",
  variable: "--font-sans",
  display: "swap",
  weight: "100 900",
});

export const displayFont = appSansFont;
export const accentFont = appSansFont;

export const condensedFont = localFont({
  src: "../app/fonts/GeistMonoVF.woff",
  display: "swap",
  weight: "100 900",
});
