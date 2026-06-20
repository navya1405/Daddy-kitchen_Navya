"use client";

import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";

const plugins = [emailOTPClient()];

export const authClient: ReturnType<
  typeof createAuthClient<{ plugins: typeof plugins }>
> = createAuthClient({
  plugins,
});

export type AuthSession = typeof authClient.$Infer.Session;
