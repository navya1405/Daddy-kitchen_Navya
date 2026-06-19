import { Suspense } from "react";

import { HomePageContent } from "@/components/public/home-page-content";
import { HomePageSkeleton } from "@/components/public/home-page-skeleton";

type PublicHomePageProps = {
  searchParams: Promise<{
    quick?: string;
    mode?: string;
    orderTiming?: string;
    date?: string;
    slot?: string;
    preOrderMode?: string;
  }>;
};

export default function PublicHomePage({ searchParams }: PublicHomePageProps) {
  return (
    <Suspense fallback={<HomePageSkeleton />}>
      <HomePageContent searchParams={searchParams} />
    </Suspense>
  );
}
