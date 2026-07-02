import { cn } from "@/lib/utils";

export type DietaryKind = "veg" | "non_veg" | "contains_egg";

/** FSSAI-style veg / non-veg mark (square frame + inner shape). */
export function DietaryBadge({
  kind,
  className,
}: {
  kind: DietaryKind;
  className?: string;
}) {
  const box = cn("size-[18px] shrink-0 sm:size-5", className);
  if (kind === "veg") {
    return (
      <svg
        className={box}
        viewBox="0 0 20 20"
        fill="none"
        role="img"
        aria-label="Vegetarian"
      >
        <rect
          x="1.25"
          y="1.25"
          width="17.5"
          height="17.5"
          rx="0.75"
          fill="#fff"
          stroke="#3D9A36"
          strokeWidth="1.5"
          vectorEffect="nonScalingStroke"
        />
        <circle cx="10" cy="10" r="4" fill="#3D9A36" />
      </svg>
    );
  }
  if (kind === "contains_egg") {
    return (
      <svg
        className={box}
        viewBox="0 0 20 20"
        fill="none"
        role="img"
        aria-label="Contains egg"
      >
        <rect
          x="1.25"
          y="1.25"
          width="17.5"
          height="17.5"
          rx="0.75"
          fill="#fff"
          stroke="#CA8A04"
          strokeWidth="1.5"
          vectorEffect="nonScalingStroke"
        />
        <circle cx="10" cy="10" r="4" fill="#CA8A04" />
      </svg>
    );
  }
  return (
    <svg
      className={box}
      viewBox="0 0 20 20"
      fill="none"
      role="img"
      aria-label="Non-vegetarian"
    >
      <rect
        x="1.25"
        y="1.25"
        width="17.5"
        height="17.5"
        rx="0.75"
        fill="#fff"
        stroke="#A05A4A"
        strokeWidth="1.5"
        vectorEffect="nonScalingStroke"
      />
      <path d="M10 5.35L14.65 13.4H5.35L10 5.35Z" fill="#A05A4A" />
    </svg>
  );
}

export function normalizeDietaryKind(
  foodType?: string | null,
): DietaryKind | null {
  if (!foodType) return null;
  if (foodType === "veg") return "veg";
  if (foodType === "contains_egg" || foodType === "egg") return "contains_egg";
  if (foodType === "non_veg" || foodType === "non-veg") return "non_veg";
  return null;
}

export function dietaryLabel(kind: DietaryKind): string {
  if (kind === "veg") return "Vegetarian";
  if (kind === "contains_egg") return "Contains egg";
  return "Non-vegetarian";
}
