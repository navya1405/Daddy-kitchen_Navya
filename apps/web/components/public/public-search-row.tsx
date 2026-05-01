"use client";

import { usePathname } from "next/navigation";

import { PublicQuickTabsSearch } from "@/components/public/public-quick-tabs-search";

export function PublicSearchRow() {
  const pathname = usePathname();
  const hidePrefixes = ["/outlets/", "/orders", "/login", "/signup", "/account", "/club"];

  const hideOnExplore =
    pathname === "/search/explore" || pathname?.startsWith("/search/explore/");
  const hideOnPrefixedRoutes = hidePrefixes.some((prefix) =>
    pathname?.startsWith(prefix),
  );
  const hideOnHome = pathname === "/" || pathname === "";
  if (hideOnExplore || hideOnPrefixedRoutes || hideOnHome) {
    return null;
  }

  return (
    <div className="bg-background px-4 pb-4 pt-0.5 sm:px-6">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-2xl">
        <PublicQuickTabsSearch />
      </div>
    </div>
  );
}
