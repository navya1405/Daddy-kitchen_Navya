"use client";

import { createAuthClient } from "better-auth/react";

export const authClient: ReturnType<typeof createAuthClient> =
  createAuthClient();

export type AuthSession = typeof authClient.$Infer.Session;
