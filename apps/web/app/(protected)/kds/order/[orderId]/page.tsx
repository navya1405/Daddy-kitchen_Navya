import { KdsOrderDetailScreen } from "@/components/kds/kds-order-detail-screen";
import { requireKdsMembership } from "@/lib/kds-auth";

type PageProps = {
  params: Promise<{ orderId: string }>;
};

export default async function KdsOrderDetailPage({ params }: PageProps) {
  await requireKdsMembership("kitchen_staff");

  const { orderId } = await params;
  return <KdsOrderDetailScreen slug={orderId} />;
}
