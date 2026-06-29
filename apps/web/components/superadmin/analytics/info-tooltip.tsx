"use client";

import { Info } from "lucide-react";

// Lightweight, dependency-free info tooltip. Reveals on hover and on keyboard
// focus (group-focus-within), so it stays accessible without a Radix primitive.
export function InfoTooltip({
  text,
  label = "More information",
}: {
  text: string;
  label?: string;
}) {
  return (
    <span className="group relative inline-flex align-middle">
      <button
        type="button"
        aria-label={label}
        className="inline-flex items-center text-muted-foreground/70 transition-colors hover:text-foreground focus:outline-none focus-visible:text-foreground"
      >
        <Info className="size-3.5" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-20 mt-1.5 w-56 -translate-x-1/2 rounded-md border border-border bg-popover px-3 py-2 text-[0.6875rem] font-normal leading-relaxed text-popover-foreground opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}

export const NPS_TOOLTIP =
  "Net Promoter Score from 1–5★ reviews: 5★ counts as a promoter, 4★ is passive, and 1–3★ is a detractor. Score = (promoters − detractors) ÷ reviews × 100, ranging from −100 to +100. Shows “—” when there are no reviews in the period.";
