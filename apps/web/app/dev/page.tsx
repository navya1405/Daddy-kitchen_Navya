import { DevRouteOverview } from "@/components/public/dev-route-overview";
import { fetchActiveBranches } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function DevPage() {
  const runtime = await getRequestRuntimeConfig();
  const branches = await fetchActiveBranches(runtime);

  return <DevRouteOverview runtime={runtime} branches={branches} />;
}
