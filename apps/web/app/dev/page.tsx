import { DevRouteOverview } from "@/components/public/dev-route-overview";
import { fetchActiveOutlets } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function DevPage() {
  const runtime = await getRequestRuntimeConfig();
  const outlets = await fetchActiveOutlets(runtime);

  return <DevRouteOverview runtime={runtime} outlets={outlets} />;
}
