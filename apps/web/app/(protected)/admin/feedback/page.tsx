import { FeedbackManager } from "@/components/admin/feedback/feedback-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminFeedbackPage() {
  const runtime = await getRequestRuntimeConfig();
  return <FeedbackManager market={runtime.market.market} />;
}
