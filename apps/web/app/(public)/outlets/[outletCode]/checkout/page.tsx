import { redirect } from "next/navigation";

type CheckoutPageProps = {
  params: Promise<{ outletCode: string }>;
};

/** Checkout is folded into the cart — pay there after choosing how you want the order. */
export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { outletCode } = await params;
  redirect(`/outlets/${outletCode}/cart`);
}
