export const PUBLIC_QUICK_MODES = [
  "delivery",
  "pre-order",
  "take-away",
] as const;

export type PublicQuickMode = (typeof PUBLIC_QUICK_MODES)[number];
export type PublicUrlMode = "delivery" | "takeaway" | "preorder";

export const PUBLIC_QUICK_TAB_OPTIONS: {
  quick: PublicQuickMode;
  label: string;
}[] = [
  { quick: "delivery", label: "DELIVERY" },
  { quick: "pre-order", label: "PRE ORDER" },
  { quick: "take-away", label: "TAKE AWAY" },
];

export function parsePublicQuickMode(
  value: string | undefined | null,
): PublicQuickMode {
  if (value === "dine-in") return "take-away";
  if (value === "takeaway") return "take-away";
  if (value === "pickup") return "take-away";
  if (value === "preorder") return "pre-order";
  if (value && (PUBLIC_QUICK_MODES as readonly string[]).includes(value)) {
    return value as PublicQuickMode;
  }
  return "delivery";
}

export function publicQuickModeToUrlMode(mode: PublicQuickMode): PublicUrlMode {
  if (mode === "take-away") return "takeaway";
  if (mode === "pre-order") return "preorder";
  return "delivery";
}
