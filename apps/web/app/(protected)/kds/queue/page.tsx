import { KdsQueueScreen } from "@/components/kds/kds-queue-screen";
import { requireKdsMembership } from "@/lib/kds-auth";

export const dynamic = "force-dynamic";

export default async function KdsQueuePage() {
  await requireKdsMembership("kitchen_staff");

  return <KdsQueueScreen />;
}
