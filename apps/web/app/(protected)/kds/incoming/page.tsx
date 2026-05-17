import { KdsIncomingScreen } from "@/components/kds/kds-incoming-screen";
import { requireKdsMembership } from "@/lib/kds-auth";

export const dynamic = "force-dynamic";

export default async function KdsKitchenIncomingPage() {
  await requireKdsMembership("kitchen_staff");

  return <KdsIncomingScreen />;
}
