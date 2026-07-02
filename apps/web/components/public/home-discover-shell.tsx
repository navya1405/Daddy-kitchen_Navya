"use client";

import type { ReactNode } from "react";

import { HomeFulfillmentMotionProvider } from "@/components/public/home-fulfillment-motion";
import { PublicQuickTabsSearch } from "@/components/public/public-quick-tabs-search";

type HomeDiscoverShellProps = {
  children: ReactNode;
};

/**
 * Home discover block: fulfillment tabs + search, merged with the hero block
 * passed as `children` (no seam between search and hero).
 */
export function HomeDiscoverShell({ children }: HomeDiscoverShellProps) {
  return (
    <HomeFulfillmentMotionProvider>
      <div className="w-full overflow-hidden rounded-2xl md:rounded-[1.25rem]">
        <PublicQuickTabsSearch />
        {children}
      </div>
    </HomeFulfillmentMotionProvider>
  );
}
