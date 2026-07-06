import { Suspense } from "react";

import { HomeBodySkeleton } from "@/components/public/home-body-skeleton";
import { HomeCatalogContent } from "@/components/public/home-catalog-content";
import { HomeFulfillmentHeroShell } from "@/components/public/home-fulfillment-hero-shell";
import { HomeHeroContent } from "@/components/public/home-hero-content";
import { HomeHeroInnerSkeleton } from "@/components/public/home-hero-inner-skeleton";
import type { HomeSearchParams } from "@/lib/home-page-data";

type HomePageContentProps = {
  searchParams: Promise<HomeSearchParams>;
};

export function HomePageContent({ searchParams }: HomePageContentProps) {
  return (
    <>
      <HomeFulfillmentHeroShell>
        <Suspense fallback={<HomeHeroInnerSkeleton />}>
          <HomeHeroContent searchParams={searchParams} />
        </Suspense>
      </HomeFulfillmentHeroShell>

      <Suspense fallback={<HomeBodySkeleton />}>
        <HomeCatalogContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
