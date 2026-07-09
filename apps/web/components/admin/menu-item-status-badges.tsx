import type { MenuItemDto } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Stock / visibility states for admin menu items — keep in sync with menu-item-form copy. */
export const menuItemStatusStyles = {
  available:
    "border-emerald-300 bg-transparent text-emerald-700 dark:border-emerald-800/60 dark:text-emerald-300",
  unavailable:
    "border-amber-300 bg-transparent text-amber-700 dark:border-amber-800/60 dark:text-amber-300",
  inactive:
    "border-slate-300 bg-transparent text-slate-600 dark:border-slate-700 dark:text-slate-400",
} as const;

const statusDotStyles = {
  available: "bg-emerald-500",
  unavailable: "bg-amber-500",
  inactive: "bg-slate-500",
} as const;

function StatusDot({ tone }: { tone: keyof typeof statusDotStyles }) {
  return (
    <span
      className={cn("size-2 shrink-0 rounded-full", statusDotStyles[tone])}
      aria-hidden
    />
  );
}

type MenuItemAvailabilityBadgeProps = {
  isAvailable: boolean;
  className?: string;
  /** When false, renders a static badge (no button wrapper). */
  interactive?: boolean;
  onClick?: () => void;
  disabled?: boolean;
};

export function MenuItemAvailabilityBadge({
  isAvailable,
  className,
  interactive = false,
  onClick,
  disabled = false,
}: MenuItemAvailabilityBadgeProps) {
  const label = isAvailable ? "Available" : "Unavailable";
  const tone = isAvailable ? "available" : "unavailable";

  const badge = (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 border font-semibold normal-case tracking-normal",
        menuItemStatusStyles[tone],
        className,
      )}
    >
      <StatusDot tone={tone} />
      {label}
    </Badge>
  );

  if (!interactive) {
    return badge;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
      aria-label={
        isAvailable ? "Mark item unavailable" : "Mark item available"
      }
    >
      {badge}
    </button>
  );
}

export function MenuItemInactiveBadge({ className }: { className?: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 border font-semibold normal-case tracking-normal",
        menuItemStatusStyles.inactive,
        className,
      )}
    >
      <StatusDot tone="inactive" />
      Inactive
    </Badge>
  );
}

/** Active items show stock; inactive items show visibility only. */
export function MenuItemStatusBadges({
  item,
  onToggleAvailability,
  isMutating = false,
}: {
  item: MenuItemDto;
  onToggleAvailability?: () => void;
  isMutating?: boolean;
}) {
  if (!item.isActive) {
    return <MenuItemInactiveBadge />;
  }

  return (
    <MenuItemAvailabilityBadge
      isAvailable={item.isAvailable}
      interactive={Boolean(onToggleAvailability)}
      onClick={onToggleAvailability}
      disabled={isMutating}
    />
  );
}
