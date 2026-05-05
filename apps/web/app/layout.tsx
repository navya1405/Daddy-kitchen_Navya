import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";

import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Daddy's Cloud Kitchen",
  description: "Multi-brand ordering platform for Daddy's Cloud Kitchen.",
};

import { QueryProvider } from "@/providers/query-provider";
import { RuntimeProvider } from "@/providers/runtime-provider";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const runtime = await getRequestRuntimeConfig();

  return (
    <html lang="en" className={plusJakarta.variable}>
      <body>
        <RuntimeProvider
          value={{
            market: runtime.market.market,
            currency: runtime.market.currency,
            locale: runtime.market.locale,
            apiUrl: runtime.publicApiUrl,
            apiBasePath: runtime.apiBasePath,
          }}
        >
          <QueryProvider>{children}</QueryProvider>
        </RuntimeProvider>
      </body>
    </html>
  );
}
