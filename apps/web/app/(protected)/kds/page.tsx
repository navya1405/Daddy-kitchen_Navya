import { KdsHomeEntry } from "@/components/kds/kds-home-entry";

/** Root `/kds` — station pick (kitchen vs counter); workspace routes live under `/kds/incoming`, `/kds/counter`, etc. */
export const dynamic = "force-static";

export default function KdsHomePage() {
  return <KdsHomeEntry />;
}
