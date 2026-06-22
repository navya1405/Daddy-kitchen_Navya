import { SettingsManager } from "@/components/superadmin/settings/settings-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SuperadminSettingsPage() {
  const runtime = await getRequestRuntimeConfig();
  return <SettingsManager market={runtime.market.market} />;
}
