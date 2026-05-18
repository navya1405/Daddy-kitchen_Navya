import { KdsReadyDetailScreen } from "@/components/kds/kds-ready-detail-screen";

type PageProps = {
  params: Promise<{ orderId: string }>;
};

export default async function KdsReadyDetailPage({ params }: PageProps) {
  const { orderId } = await params;
  return <KdsReadyDetailScreen orderId={orderId} />;
}
