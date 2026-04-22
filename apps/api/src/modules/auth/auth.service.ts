import { fromNodeHeaders } from "better-auth/node";
import type { Request } from "express";

import { auth } from "@/lib/auth.js";

export async function readSessionFromRequest(request: Request) {
  return auth.api.getSession({
    headers: fromNodeHeaders(request.headers),
  });
}
