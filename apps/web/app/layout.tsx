import type { Metadata } from "next";

import "./globals.css";
import { appSansFont } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Daddy's Cloud Kitchen",
  description: "Multi-brand ordering platform for Daddy's Cloud Kitchen.",
};

import { QueryProvider } from "@/providers/query-provider";
import { RuntimeProvider } from "@/providers/runtime-provider";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { Toaster } from "@/components/ui/sonner";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const runtime = await getRequestRuntimeConfig();

  return (
    <html lang="en" className={appSansFont.variable}>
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
          <QueryProvider>
            {children}
            <Toaster position="top-center" />
          </QueryProvider>
        </RuntimeProvider>
      </body>
    </html>
  );
}
