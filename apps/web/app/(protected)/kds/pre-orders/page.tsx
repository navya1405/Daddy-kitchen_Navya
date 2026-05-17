import { KdsPreOrdersScreen } from "@/components/kds/kds-pre-orders-screen";
import { requireKdsMembership } from "@/lib/kds-auth";

export const dynamic = "force-dynamic";

export default async function KdsPreOrdersPage() {
  await requireKdsMembership("kitchen_staff");

  return <KdsPreOrdersScreen />;
}
