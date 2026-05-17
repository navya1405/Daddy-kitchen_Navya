import { KdsCompletedDetailScreen } from "@/components/kds/kds-completed-detail-screen";
import { requireKdsMembership } from "@/lib/kds-auth";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function KdsCompletedDetailPage({ params }: PageProps) {
  await requireKdsMembership("kitchen_staff");

  const { slug } = await params;
  return <KdsCompletedDetailScreen slug={slug} />;
}
