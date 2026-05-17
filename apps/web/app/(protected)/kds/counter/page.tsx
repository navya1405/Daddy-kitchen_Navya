import { KdsCounterScreen } from "@/components/kds/kds-counter-screen";
import { requireKdsMembership } from "@/lib/kds-auth";

export const dynamic = "force-dynamic";

export default async function KdsCounterPage() {
  await requireKdsMembership("counter_staff");

  return <KdsCounterScreen />;
}
