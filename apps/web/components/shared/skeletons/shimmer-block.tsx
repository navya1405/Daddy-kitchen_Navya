import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Shimmer block — use inside the page's own layout divs. */
export function Shimmer({
  className,
  ...props
}: React.ComponentProps<typeof Skeleton>) {
  return <Skeleton className={cn(className)} {...props} />;
}

export { Skeleton as ShimmerBlock };
