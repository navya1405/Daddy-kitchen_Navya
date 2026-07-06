import { HomeEntry } from "@/components/public/home-entry";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { loadHomeHeroData, type HomeSearchParams } from "@/lib/home-page-data";

type HomeHeroContentProps = {
  searchParams: Promise<HomeSearchParams>;
};

export async function HomeHeroContent({ searchParams }: HomeHeroContentProps) {
  const data = await loadHomeHeroData(searchParams);
  const {
    quickMode,
    defaultOutletCode,
    outlets,
    selectedPreorderDate,
    selectedPreorderSlot,
    selectedPreOrderMode,
    preorderHome,
    catalogHome,
  } = data;

  if (defaultOutletCode && !preorderHome && !catalogHome) {
    return (
      <PageStatusPanel
        title="We couldn't load the homepage"
        description="Something went wrong reaching our kitchens. Please refresh the page or try again shortly."
      />
    );
  }

  return (
    <HomeEntry
      quickMode={quickMode}
      fallbackOutletCode={defaultOutletCode ?? outlets[0]?.code ?? null}
      selectedPreorderDate={selectedPreorderDate}
      selectedPreorderSlot={selectedPreorderSlot}
      selectedPreOrderMode={selectedPreOrderMode}
      preorderSlots={preorderHome?.availableSlots ?? []}
      banners={catalogHome?.banners ?? []}
    />
  );
}
