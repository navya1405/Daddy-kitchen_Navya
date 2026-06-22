import { headers } from "next/headers";

import { DaddyClubPage } from "@/components/public/daddy-club-page";
import { fetchClubOffers } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";

export default async function DaddyClubRoutePage() {
  const requestHeaders = await headers();
  const [runtime, sessionResult] = await Promise.all([
    getRequestRuntimeConfig(),
    getServerSessionSafely({ headers: requestHeaders }),
  ]);

  const isSignedIn =
    sessionResult.status === "ok" && Boolean(sessionResult.session?.user);

  // Daddy's Club is a members-only surface: guests are prompted to sign in and
  // never receive offer codes, so we skip the fetch entirely when signed out.
  const offers = isSignedIn
    ? await fetchClubOffers(runtime, requestHeaders.get("cookie"))
    : null;

  return (
    <DaddyClubPage
      offers={offers?.offers ?? []}
      isSignedIn={isSignedIn}
      currency={runtime.market.currency}
      locale={runtime.market.locale}
    />
  );
}
