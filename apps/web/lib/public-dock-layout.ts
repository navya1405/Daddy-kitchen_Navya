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

/**
 * Drag-to-dismiss bottom drawer (vaul) for the menu item detail. Full-width on
 * phones, centred and capped at ~480px on larger screens so the hero image
 * doesn't blow up. Trailing `!` (Tailwind v4 important) overrides vaul's
 * built-in bottom-direction defaults (mt-24, max-h-[80vh], rounded-t-xl,
 * border-t).
 */
export const menuItemDetailDrawerClassName = cn(
  publicAboveDockLayerClass,
  "mx-auto w-full max-w-[30rem]",
  "mt-0! max-h-[85dvh]!",
  "rounded-t-[1.75rem]! border-0! bg-card p-0",
  "shadow-[0_-12px_48px_rgba(15,23,42,0.14)]",
  "overflow-hidden",
);

export const menuItemDetailDrawerOverlayClassName = cn(
  publicAboveDockLayerClass,
  "bg-black/45 supports-backdrop-filter:backdrop-blur-[2px]",
);
