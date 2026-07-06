import { Suspense } from "react";

import { HomeDiscoverShell } from "@/components/public/home-discover-shell";
import { HomePageContent } from "@/components/public/home-page-content";
import { HomePageMotion } from "@/components/public/home-page-motion";
import type { HomeSearchParams } from "@/lib/home-page-data";

type PublicHomePageProps = {
  searchParams: Promise<HomeSearchParams>;
};

export default function PublicHomePage({ searchParams }: PublicHomePageProps) {
  return (
    <HomePageMotion>
      <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-3 sm:px-6">
        <HomeDiscoverShell>
          <HomePageContent searchParams={searchParams} />
        </HomeDiscoverShell>
      </div>
    </HomePageMotion>
  );
}
