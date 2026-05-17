import { redirectToKdsMembershipHome } from "@/lib/kds-auth";

/** Root `/kds` — station pick (kitchen vs counter); workspace routes live under `/kds/incoming`, `/kds/counter`, etc. */
export const dynamic = "force-dynamic";

export default async function KdsHomePage() {
  await redirectToKdsMembershipHome();
}
