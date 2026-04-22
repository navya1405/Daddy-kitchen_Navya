import { CartProvider } from "@/components/public/cart-provider";
import { PublicBottomDock } from "@/components/public/public-bottom-dock";
import { PublicSearchRow } from "@/components/public/public-search-row";
import { PublicTopBar } from "@/components/public/public-top-bar";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const runtime = await getRequestRuntimeConfig();

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col bg-white">
        <PublicTopBar />
        <PublicSearchRow />
        <main className="flex-1 pb-[calc(5.5rem+5.75rem+1rem+env(safe-area-inset-bottom,0px))]">
          {children}
        </main>
        <PublicBottomDock locale={runtime.market.locale} />
      </div>
    </CartProvider>
  );
}
