import { Suspense } from "react";

import { SearchPageContent } from "@/components/public/search-page-content";
import { SearchPageSkeleton } from "@/components/public/search-page-skeleton";

type SearchPageProps = {
  searchParams: Promise<{
    q?: string;
    quick?: string;
    mode?: string;
    date?: string;
  }>;
};

export default function SearchPage({ searchParams }: SearchPageProps) {
  return (
    <Suspense fallback={<SearchPageSkeleton />}>
      <SearchPageContent searchParams={searchParams} />
    </Suspense>
  );
}
