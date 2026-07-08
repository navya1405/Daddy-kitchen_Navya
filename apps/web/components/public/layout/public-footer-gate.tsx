"use client";

import { usePathname } from "next/navigation";

import { PublicFooter } from "@/components/public/layout/public-footer";
import { isPublicAuthEntryPath, PUBLIC_PRIMARY_NAV } from "@/lib/public-nav";

/** Floating bottom-dock clearance — keeps the dock from overlapping content. */
const DOCK_CLEARANCE =
  "pb-[calc(5.5rem+5.75rem+1rem+env(safe-area-inset-bottom,0px))]";

/**
 * Renders the site footer only on the primary-nav tab pages (Home, Browse,
 * Orders, Club, Account). On every other public page (outlet, cart, checkout,
 * login, …) the footer is a distraction, so we render only the dock clearance
 * spacer to keep the floating dock from overlapping content.
 */
const NO_FOOTER_PATHS = ["/orders"];

export function PublicFooterGate() {
  const pathname = usePathname() ?? "/";
  if (isPublicAuthEntryPath(pathname)) {
    return null;
  }
  const showFooter =
    PUBLIC_PRIMARY_NAV.some((item) => item.match(pathname)) &&
    !NO_FOOTER_PATHS.some((p) => pathname.startsWith(p));

  if (!showFooter) {
    return <div className={DOCK_CLEARANCE} aria-hidden />;
  }

  return (
    <div className={`bg-muted/50 ${DOCK_CLEARANCE}`}>
      <PublicFooter />
    </div>
  );
}
