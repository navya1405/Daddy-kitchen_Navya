import Link from "next/link";

import { ChevronRight, Zap } from "lucide-react";

import { HomeHero } from "@/components/public/home-hero";
import { HomeOffersCarousel } from "@/components/public/home-offers-carousel";
import { KitchenShowcaseCard } from "@/components/public/kitchen-showcase-card";
import { Button } from "@/components/ui/button";
import { SHOWCASE_KITCHENS } from "@/lib/home-showcase";
import { fetchActiveOutlets } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

function resolveKitchenHref(
  kitchenName: string,
  outlets: { name: string; code: string }[],
): string {
  const match = outlets.find(
    (o) => o.name.toLowerCase() === kitchenName.toLowerCase(),
  );
  if (match) return `/outlets/${match.code}`;
  return `/search?q=${encodeURIComponent(kitchenName)}`;
}

export default async function PublicHomePage() {
  const runtime = await getRequestRuntimeConfig();
  const outlets = await fetchActiveOutlets(runtime);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-5 sm:px-6">
      <HomeHero
        orderHref={
          outlets[0] ? `/outlets/${outlets[0].code}` : "/search"
        }
      />

      {/* Kitchens */}
      <section className="mt-7 rounded-xl border border-[#ffd4b8] bg-[#fffaf7] sm:mt-8">
        <div className="rounded-[0.6875rem] bg-white px-4 py-5 sm:px-6 sm:py-6">
          <div className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffc999] bg-[#fff3e8] px-2.5 py-1 text-[0.625rem] font-bold uppercase tracking-[0.2em] text-[#c94f00]">
                <Zap className="size-3 text-[#FF7D29]" strokeWidth={2.5} />
                Curated for you
              </span>
              <div className="flex flex-wrap items-end gap-x-2 gap-y-1">
                <h2 className="text-[1.5rem] font-extrabold leading-none tracking-[-0.03em] text-[#9a3412] sm:text-[1.625rem]">
                  Kitchens near you
                </h2>
                <span className="mb-0.5 inline-flex items-center rounded-full border border-[#ffb885] bg-[#fff7ed] px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-[#ea580c]">
                  6 brands
                </span>
              </div>
              <p className="max-w-lg text-[0.8125rem] leading-relaxed text-[#c2410c]/90 sm:text-[0.84375rem]">
                Pick a virtual kitchen — each one is crafted for speed, taste,
                and everyday cravings.
              </p>
            </div>
            <Button
              variant="outline"
              asChild
              className="h-10 shrink-0 gap-2 self-start rounded-full border-[#ffb885] bg-white px-1.5 pl-4 text-[0.8125rem] font-semibold text-[#c2410c] transition hover:border-[#FF7D29] hover:bg-[#fff7ed] hover:text-[#9a3412]"
            >
              <Link href="/search">
                See all
                <span className="grid size-8 place-items-center rounded-full bg-[#FF7D29] text-white">
                  <ChevronRight className="size-4" strokeWidth={2.5} />
                </span>
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {SHOWCASE_KITCHENS.map((kitchen) => (
              <KitchenShowcaseCard
                key={kitchen.slug}
                kitchen={kitchen}
                href={resolveKitchenHref(kitchen.name, outlets)}
              />
            ))}
          </div>
        </div>
      </section>

      <HomeOffersCarousel />
    </div>
  );
}
