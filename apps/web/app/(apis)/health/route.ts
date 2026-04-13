import { NextResponse } from "next/server";

import { getRequestRuntimeConfig } from "@/lib/runtime";

export async function GET() {
  const runtime = await getRequestRuntimeConfig();

  return NextResponse.json({
    data: {
      status: "ok",
      app: "web",
      market: runtime.market.market,
      stage: runtime.stage,
      timestamp: new Date().toISOString(),
    },
  });
}
