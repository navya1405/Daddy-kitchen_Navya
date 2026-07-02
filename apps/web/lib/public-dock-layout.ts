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

/** Tab bar + dock padding + safe area — bottom offset for sheets above the nav. */
export const menuItemDetailSheetClassName = cn(
  publicAboveDockLayerClass,
  "!left-1/2 !right-auto -translate-x-1/2",
  publicBottomDockTrackWidthClass,
  "!bottom-[calc(4.75rem+max(0.5rem,env(safe-area-inset-bottom,0px)))]",
  "flex max-h-[min(calc(100dvh-5.5rem-env(safe-area-inset-bottom,0px)),min(78dvh,680px))] flex-col overflow-hidden",
  "rounded-2xl border border-border bg-card p-0 shadow-lg",
);

export const menuItemDetailSheetOverlayClassName = publicAboveDockLayerClass;
