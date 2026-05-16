import { Suspense } from "react";

import { OutletSelectorMount } from "@/components/public/outlet-selector-mount";
import { PublicBottomDock } from "@/components/public/public-bottom-dock";
import { PublicBreadcrumbsBar } from "@/components/public/public-breadcrumbs-bar";
import { PublicPreorderRow } from "@/components/public/public-preorder-row";
import { PublicSearchBar } from "@/components/public/public-search-bar";
import { PublicTopBar } from "@/components/public/public-top-bar";
import { fetchHomepageBootstrap } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { readSelectedOutletCookie } from "@/lib/storage/selected-outlet-server";

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [runtime, selectedOutletCode] = await Promise.all([
    getRequestRuntimeConfig(),
    readSelectedOutletCookie(),
  ]);
  const bootstrap = await fetchHomepageBootstrap(runtime, {
    outletCode: selectedOutletCode,
  });
  const outlets = bootstrap?.outlets ?? [];
  const selectedOutlet = selectedOutletCode
    ? (bootstrap?.selectedOutlet ??
      outlets.find((outlet) => outlet.code === selectedOutletCode) ??
      null)
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <PublicTopBar
          initialOutlets={outlets}
          initialSelectedOutlet={selectedOutlet}
        />
        <Suspense fallback={null}>
          <PublicSearchBar />
        </Suspense>
        <Suspense fallback={null}>
          <PublicPreorderRow />
        </Suspense>
      </div>
      <PublicBreadcrumbsBar initialOutlets={outlets} />
      <main className="flex-1 pb-[calc(5.5rem+5.75rem+1rem+env(safe-area-inset-bottom,0px))]">
        {children}
      </main>
      <PublicBottomDock locale={runtime.market.locale} />
      <OutletSelectorMount initialOutlets={outlets} />
    </div>
  );
}
