import Link from "next/link";

import { ArrowUpRight, Clock3 } from "lucide-react";

import type { ShowcaseKitchen } from "@/lib/home-showcase";

type KitchenShowcaseCardProps = {
  kitchen: ShowcaseKitchen;
  href: string;
};

export function KitchenShowcaseCard({ kitchen, href }: KitchenShowcaseCardProps) {
  return (
    <article>
      <Link
        href={href}
        className="group flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white outline-none transition-colors hover:border-[#ffb885] focus-visible:ring-2 focus-visible:ring-[#FF7D29]/30 focus-visible:ring-offset-2"
      >
        {/* Image placeholder — flat gray only */}
        <div className="relative aspect-[1.05/1] bg-[#e5e5e5]">
          <div className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3">
            <div
              className="flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-2.5 py-1 text-[0.6875rem] font-semibold text-[#9a3412]"
              aria-label={`${kitchen.rating} average rating · ${kitchen.timeRange}`}
            >
              <span className="tabular-nums tracking-tight">{kitchen.rating}</span>
              <span className="text-neutral-400" aria-hidden>
                |
              </span>
              <span className="flex items-center gap-1 tabular-nums text-[#c2410c]">
                <Clock3 className="size-3 shrink-0 text-[#ea580c]" strokeWidth={2} />
                {kitchen.timeRange.replace(" MIN", " min")}
              </span>
            </div>
          </div>
        </div>

        <div className="border-t border-[#ffedd5] bg-white px-4 pb-4 pt-3.5 sm:px-[1.125rem] sm:pb-4 sm:pt-4">
          <div className="h-px w-9 bg-[#FF7D29]" />
          <h3 className="mt-2 text-[0.9375rem] font-semibold leading-snug tracking-[-0.022em] text-[#9a3412] sm:text-base">
            {kitchen.name}
          </h3>
          <p className="mt-1 text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-[#ea580c]">
            {kitchen.tagline}
          </p>
          <p className="mt-2.5 text-[0.75rem] leading-[1.55] text-[#c2410c]/85 sm:text-[0.78125rem]">
            {kitchen.description}
          </p>

          <div className="mt-4 flex items-center justify-between border-t border-[#ffedd5] pt-3.5">
            <span className="text-[0.6875rem] font-semibold tracking-wide text-[#FF7D29] group-hover:text-[#ea580c]">
              View kitchen
            </span>
            <span className="flex size-9 items-center justify-center rounded-full bg-[#FF7D29] text-white transition-colors group-hover:bg-[#ea580c]">
              <ArrowUpRight className="size-[1.05rem]" strokeWidth={2} />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
