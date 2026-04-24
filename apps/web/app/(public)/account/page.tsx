import { GuestAccountShell } from "@/components/public/guest-account-shell";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AccountPage() {
  const runtime = await getRequestRuntimeConfig();
  return <GuestAccountShell market={runtime.market.market} />;
}
