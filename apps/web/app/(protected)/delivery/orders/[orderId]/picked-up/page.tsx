import { DeliveryPickedUpConfirmScreen } from "@/components/delivery/delivery-picked-up-confirm-screen";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ orderId: string }>;
};

export default async function DeliveryPickedUpPage({ params }: PageProps) {
  const { orderId } = await params;
  return <DeliveryPickedUpConfirmScreen orderId={orderId} />;
}
