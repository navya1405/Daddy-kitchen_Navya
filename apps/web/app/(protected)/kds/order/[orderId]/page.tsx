import { KdsOrderDetailScreen } from "@/components/kds/kds-order-detail-screen";

type PageProps = {
  params: Promise<{ orderId: string }>;
};

export default async function KdsOrderDetailPage({ params }: PageProps) {
  const { orderId } = await params;
  return <KdsOrderDetailScreen slug={orderId} />;
}
