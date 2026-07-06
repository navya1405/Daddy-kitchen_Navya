import { cn } from "@/lib/utils";

/** Horizontal padding on `PublicBottomDock` — keep overlays aligned with the tab bar. */
export const publicBottomDockInsetClass = "px-3 sm:px-4";

/** Inner width track shared by the tab bar, cart chip, and menu item sheet. */
export const publicBottomDockTrackClass = "w-full max-w-6xl";

/**
 * Exact width of the nav bar track (viewport minus dock horizontal padding,
 * capped at 6xl). Use on fixed/centred panels that should line up with the dock.
 */
export const publicBottomDockTrackWidthClass =
  "w-[calc(100%-1.5rem)] max-w-6xl sm:w-[calc(100%-2rem)]";

/** Must sit above `PublicBottomDock` (`z-[100000]`). */
export const publicAboveDockLayerClass = "z-[100010]";

/** Full-width bottom sheet for menu item detail (slides up from bottom). */
export const menuItemDetailSheetClassName = cn(
  publicAboveDockLayerClass,
  "!inset-x-0 !left-0 !right-0 !translate-x-0",
  "!bottom-0",
  "flex max-h-[min(92dvh,820px)] flex-col overflow-hidden",
  "rounded-t-[1.75rem] border-0 bg-card p-0",
  "shadow-[0_-12px_48px_rgba(15,23,42,0.14)]",
);

export const menuItemDetailSheetOverlayClassName = cn(
  publicAboveDockLayerClass,
  "bg-black/45 supports-backdrop-filter:backdrop-blur-[2px]",
);
