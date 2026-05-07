export const PUBLIC_QUICK_MODES = ["delivery", "pre-order", "take-away"] as const;

export type PublicQuickMode = (typeof PUBLIC_QUICK_MODES)[number];

export const PUBLIC_QUICK_TAB_OPTIONS: { quick: PublicQuickMode; label: string }[] = [
  { quick: "delivery", label: "DELIVERY" },
  { quick: "pre-order", label: "PRE ORDER" },
  { quick: "take-away", label: "TAKE AWAY" },
];

export function parsePublicQuickMode(value: string | undefined | null): PublicQuickMode {
  if (value === "dine-in") return "take-away";
  if (value && (PUBLIC_QUICK_MODES as readonly string[]).includes(value)) {
    return value as PublicQuickMode;
  }
  return "delivery";
}
