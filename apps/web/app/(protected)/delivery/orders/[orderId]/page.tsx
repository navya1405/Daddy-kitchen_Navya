import { DeliveryOrderDetailScreen } from "@/components/delivery/delivery-order-detail-screen";

export const dynamic = "force-dynamic";

type DeliveryOrderPageProps = {
  params: Promise<{ orderId: string }>;
};

export default async function DeliveryOrderPage({
  params,
}: DeliveryOrderPageProps) {
  const { orderId } = await params;
  return <DeliveryOrderDetailScreen orderId={orderId} />;
}
