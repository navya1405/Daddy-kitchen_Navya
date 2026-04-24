"use client";

import type { ReactNode } from "react";

import { PublicQuickTabsSearch } from "@/components/public/public-quick-tabs-search";

/**
 * Home discover block: fulfillment tabs + search, merged with the hero block
 * passed as `children` (no seam between search and hero).
 */
export function HomeDiscoverShell({ children }: { children: ReactNode }) {
  return (
    <div className="w-full overflow-hidden rounded-2xl md:rounded-[1.25rem]">
      <PublicQuickTabsSearch />
      {children}
    </div>
  );
}
