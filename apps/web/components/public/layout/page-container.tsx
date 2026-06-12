import * as React from "react";
import { cn } from "@/lib/utils";

interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Maximum width variant */
  size?: "default" | "narrow" | "wide" | "full";
  /** Add bottom padding for mobile nav */
  withMobileNav?: boolean;
}

const sizeClasses = {
  narrow: "max-w-4xl",
  default: "max-w-6xl",
  wide: "max-w-7xl",
  full: "max-w-none",
};

/**
 * PageContainer - Responsive max-width wrapper with consistent padding
 * Use this to wrap page content for consistent horizontal padding and max-width
 */
export function PageContainer({
  children,
  className,
  size = "default",
  withMobileNav = true,
  ...props
}: PageContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 sm:px-6 lg:px-8",
        sizeClasses[size],
        withMobileNav && "pb-20 lg:pb-0",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
