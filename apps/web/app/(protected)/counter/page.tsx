import { redirect } from "next/navigation";

import { KDS_COUNTER_PATH } from "@/components/kds/kds-routes";
import { requireKdsMembership } from "@/lib/kds-auth";

export const dynamic = "force-dynamic";

export default async function CounterPage() {
  await requireKdsMembership("counter_staff");

  redirect(KDS_COUNTER_PATH);
}
