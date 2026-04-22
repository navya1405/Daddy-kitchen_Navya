import { getDependencySnapshot } from "@/bootstrap/dependencies.js";
import type { RequestContext } from "@/middleware/request-context.js";

export async function getReadinessStatus() {
  const snapshot = await getDependencySnapshot();
  const ready = !snapshot.stopping && snapshot.database.status === "ready";

  return {
    status: ready ? "ok" : "degraded",
    ready,
    dependencies: [snapshot.database],
  };
}

export async function getHealthStatus(context: RequestContext) {
  const snapshot = await getDependencySnapshot();

  return {
    app: context.appName,
    stage: context.stage,
    market: context.market.market,
    requestId: context.requestId,
    uptimeSeconds: Number(process.uptime().toFixed(2)),
    timestamp: new Date().toISOString(),
    stopping: snapshot.stopping,
    dependencies: [snapshot.database],
  };
}
