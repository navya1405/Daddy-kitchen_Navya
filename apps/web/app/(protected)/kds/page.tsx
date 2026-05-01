import { KdsIncomingScreen } from "@/components/kds/kds-incoming-screen";

/** Incoming board — default `/KDS` route (no extra redirect hop). */
export const dynamic = "force-static";

export default function KdsHomePage() {
  return <KdsIncomingScreen />;
}
