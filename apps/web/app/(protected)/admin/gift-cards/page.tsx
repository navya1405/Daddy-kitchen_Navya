import { GiftCardsManager } from "@/components/admin/gift-cards-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminGiftCardsPage() {
  const runtime = await getRequestRuntimeConfig();
  return <GiftCardsManager market={runtime.market.market} />;
}
