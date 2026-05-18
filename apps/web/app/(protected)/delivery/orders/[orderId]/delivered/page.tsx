import { DeliveryDeliveredConfirmScreen } from "@/components/delivery/delivery-delivered-confirm-screen";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ orderId: string }>;
};

export default async function DeliveryDeliveredPage({ params }: PageProps) {
  const { orderId } = await params;
  return <DeliveryDeliveredConfirmScreen orderId={orderId} />;
}
