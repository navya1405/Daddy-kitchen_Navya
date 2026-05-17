import { KdsActiveScreen } from "@/components/kds/kds-active-screen";
import { requireKdsMembership } from "@/lib/kds-auth";

export const dynamic = "force-dynamic";

export default async function KdsActivePage() {
  await requireKdsMembership("kitchen_staff");

  return <KdsActiveScreen />;
}
