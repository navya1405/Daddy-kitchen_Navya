import { CatalogSearchClient } from "@/components/public/catalog-search-client";
import { parsePublicQuickMode } from "@/lib/public-quick-mode";
import {
  fetchActiveOutlets,
  resolvePublicCatalogOptions,
} from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type SearchPageContentProps = {
  searchParams: Promise<{
    q?: string;
    quick?: string;
    mode?: string;
    date?: string;
  }>;
};

export async function SearchPageContent({
  searchParams,
}: SearchPageContentProps) {
  const { q = "", quick, mode, date } = await searchParams;
  const runtime = await getRequestRuntimeConfig();
  const quickMode = parsePublicQuickMode(mode ?? quick);
  const catalogOptions = resolvePublicCatalogOptions(
    { mode, quick, date },
    runtime.market.timezone,
  );
  const outlets = await fetchActiveOutlets(runtime);

  return (
    <CatalogSearchClient
      initialQuery={q}
      quickMode={quickMode}
      catalogOptions={catalogOptions}
      initialOutlets={outlets}
    />
  );
}
