import { KdsCompletedDetailScreen } from "@/components/kds/kds-completed-detail-screen";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function KdsCompletedDetailPage({ params }: PageProps) {
  const { slug } = await params;
  return <KdsCompletedDetailScreen slug={slug} />;
}
