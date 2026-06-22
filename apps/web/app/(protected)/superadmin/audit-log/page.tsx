import { AuditLogManager } from "@/components/superadmin/audit-log/audit-log-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SuperadminAuditLogPage() {
  const runtime = await getRequestRuntimeConfig();
  return <AuditLogManager market={runtime.market.market} />;
}
