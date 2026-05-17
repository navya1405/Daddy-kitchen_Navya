import { KdsCompletedScreen } from "@/components/kds/kds-completed-screen";
import { requireKdsMembership } from "@/lib/kds-auth";

export const dynamic = "force-dynamic";

export default async function KdsCompletedPage() {
  await requireKdsMembership("kitchen_staff");

  return <KdsCompletedScreen />;
}
