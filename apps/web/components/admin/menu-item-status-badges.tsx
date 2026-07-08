import { CheckCircle2, EyeOff, PauseCircle } from "lucide-react";

import type { MenuItemDto } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Stock / visibility states for admin menu items — keep in sync with menu-item-form copy. */
export const menuItemStatusStyles = {
  available:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-200",
  unavailable:
    "border-orange-200 bg-orange-50 text-orange-900 dark:border-orange-800/40 dark:bg-orange-950/40 dark:text-orange-200",
  inactive:
    "border-violet-200 bg-violet-50 text-violet-900 dark:border-violet-800/40 dark:bg-violet-950/40 dark:text-violet-200",
} as const;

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
  const Icon = isAvailable ? CheckCircle2 : PauseCircle;

  const badge = (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 border font-semibold normal-case tracking-normal",
        isAvailable
          ? menuItemStatusStyles.available
          : menuItemStatusStyles.unavailable,
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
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
        "gap-1 border font-semibold normal-case tracking-normal",
        menuItemStatusStyles.inactive,
        className,
      )}
    >
      <EyeOff className="size-3.5 shrink-0" aria-hidden />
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
