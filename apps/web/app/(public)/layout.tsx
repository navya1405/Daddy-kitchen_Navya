import { Suspense } from "react";

import { OutletSelectorMount } from "@/components/public/outlet-selector-mount";
import { PublicBottomDock } from "@/components/public/public-bottom-dock";
import { PublicBreadcrumbsBar } from "@/components/public/public-breadcrumbs-bar";
import { PublicSearchRow } from "@/components/public/public-search-row";
import { PublicSearchRowSkeleton } from "@/components/public/public-search-row-skeleton";
import { PublicTopBar } from "@/components/public/public-top-bar";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const runtime = await getRequestRuntimeConfig();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicTopBar />
      <PublicBreadcrumbsBar />
      <Suspense fallback={<PublicSearchRowSkeleton />}>
        <PublicSearchRow />
      </Suspense>
      <main className="flex-1 pb-[calc(5.5rem+5.75rem+1rem+env(safe-area-inset-bottom,0px))]">
        {children}
      </main>
      <PublicBottomDock locale={runtime.market.locale} />
      <OutletSelectorMount />
    </div>
  );
}
