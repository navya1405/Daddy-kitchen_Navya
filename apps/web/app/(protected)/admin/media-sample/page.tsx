import { PrivateMediaSample } from "@/components/admin/private-media-sample";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminMediaSamplePage() {
  const runtime = await getRequestRuntimeConfig();
  return <PrivateMediaSample market={runtime.market.market} />;
}
