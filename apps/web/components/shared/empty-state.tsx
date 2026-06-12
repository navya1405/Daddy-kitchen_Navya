import * as React from "react";
import {
  ShoppingBag,
  Search,
  MapPin,
  ClipboardList,
  AlertCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  /** Icon to display */
  icon?: LucideIcon;
  /** Title text */
  title: string;
  /** Description text */
  description?: string;
  /** Action button */
  action?: {
    label: string;
    onClick: () => void;
  };
  /** Secondary action link */
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  /** Variant style */
  variant?: "default" | "compact" | "card";
  /** Additional className */
  className?: string;
}

/**
 * EmptyState - No results/empty cart states
 */
export function EmptyState({
  icon: Icon = AlertCircle,
  title,
  description,
  action,
  secondaryAction,
  variant = "default",
  className,
}: EmptyStateProps) {
  if (variant === "compact") {
    return (
      <div
        className={cn("flex flex-col items-center py-8 text-center", className)}
      >
        <Icon className="mb-3 size-10 text-muted-foreground/50" />
        <p className="font-medium text-foreground">{title}</p>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
        {action && (
          <Button className="mt-4" size="sm" onClick={action.onClick}>
            {action.label}
          </Button>
        )}
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div
        className={cn(
          "flex flex-col items-center rounded-2xl border border-outline-ghost bg-surface-highest p-8 text-center",
          className,
        )}
      >
        <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-muted">
          <Icon className="size-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold">{title}</h3>
        {description && (
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            {description}
          </p>
        )}
        {(action || secondaryAction) && (
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            {action && <Button onClick={action.onClick}>{action.label}</Button>}
            {secondaryAction && (
              <Button variant="outline" onClick={secondaryAction.onClick}>
                {secondaryAction.label}
              </Button>
            )}
          </div>
        )}
      </div>
    );
  }

  // Default variant
  return (
    <div
      className={cn("flex flex-col items-center py-16 text-center", className)}
    >
      <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-muted">
        <Icon className="size-10 text-muted-foreground" />
      </div>
      <h2 className="text-xl font-semibold">{title}</h2>
      {description && (
        <p className="mt-2 max-w-md text-muted-foreground">{description}</p>
      )}
      {(action || secondaryAction) && (
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {action && (
            <Button size="lg" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
          {secondaryAction && (
            <Button
              size="lg"
              variant="outline"
              onClick={secondaryAction.onClick}
            >
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// Pre-configured empty states for common use cases

export function EmptyCart({ onBrowse }: { onBrowse: () => void }) {
  return (
    <EmptyState
      icon={ShoppingBag}
      title="Your cart is empty"
      description="Looks like you haven't added anything to your cart yet. Start browsing our kitchens!"
      action={{ label: "Browse Kitchens", onClick: onBrowse }}
    />
  );
}

export function NoSearchResults({
  query,
  onClear,
}: {
  query: string;
  onClear: () => void;
}) {
  return (
    <EmptyState
      icon={Search}
      title={`No results for "${query}"`}
      description="Try searching for something else or browse our popular kitchens."
      action={{ label: "Clear Search", onClick: onClear }}
    />
  );
}

export function NoKitchensNearby({
  onChangeLocation,
}: {
  onChangeLocation: () => void;
}) {
  return (
    <EmptyState
      icon={MapPin}
      title="No kitchens nearby"
      description="We don't have any kitchens delivering to your location yet. Try a different address."
      action={{ label: "Change Location", onClick: onChangeLocation }}
    />
  );
}

export function NoOrders({ onBrowse }: { onBrowse: () => void }) {
  return (
    <EmptyState
      icon={ClipboardList}
      title="No orders yet"
      description="You haven't placed any orders yet. Start exploring our delicious offerings!"
      action={{ label: "Start Ordering", onClick: onBrowse }}
    />
  );
}
