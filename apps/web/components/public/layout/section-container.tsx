import * as React from "react";
import { cn } from "@/lib/utils";

interface SectionContainerProps extends React.HTMLAttributes<HTMLElement> {
  /** Padding variant */
  spacing?: "none" | "tight" | "default" | "loose";
  /** Add a border */
  bordered?: boolean;
  /** Background variant */
  background?: "none" | "muted" | "warm" | "cool" | "card";
}

const spacingClasses = {
  none: "py-0",
  tight: "py-6 sm:py-8",
  default: "py-8 sm:py-12 lg:py-16",
  loose: "py-12 sm:py-16 lg:py-24",
};

const backgroundClasses = {
  none: "",
  muted: "bg-muted/50",
  warm: "bg-surface-warm",
  cool: "bg-surface-cool",
  card: "bg-card",
};

/**
 * SectionContainer - Content section wrapper with consistent vertical spacing
 * Use this to create visually distinct sections within a page
 */
export function SectionContainer({
  children,
  className,
  spacing = "default",
  bordered = false,
  background = "none",
  ...props
}: SectionContainerProps) {
  return (
    <section
      className={cn(
        spacingClasses[spacing],
        backgroundClasses[background],
        bordered && "border-y border-outline-ghost",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

/**
 * SectionHeader - Consistent section heading pattern
 */
export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "mb-6 flex items-end justify-between gap-4 sm:mb-8",
        className,
      )}
    >
      <div className="space-y-2">
        {eyebrow && <p className="text-label">{eyebrow}</p>}
        <h2 className="text-2xl sm:text-3xl">{title}</h2>
        {description && (
          <p className="max-w-2xl text-body-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
