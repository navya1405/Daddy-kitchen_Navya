import { headers } from "next/headers";

import { getAppRuntimeConfig } from "@repo/config";

export async function getRequestRuntimeConfig() {
  const headerStore = await headers();
  return getAppRuntimeConfig({ host: headerStore.get("host") });
}
