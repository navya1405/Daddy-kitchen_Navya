import { readEnv } from "@repo/config";
import { prisma } from "@repo/db";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

function collectTrustedOrigins() {
  const env = readEnv();

  return Array.from(
    new Set(
      [
        env.PUBLIC_APP_URL,
        env.UK_PUBLIC_URL,
        env.IN_PUBLIC_URL,
        env.BETTER_AUTH_URL,
      ]
        .filter((value): value is string => Boolean(value))
        .map((value) => new URL(value).origin),
    ),
  );
}

const env = readEnv();

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  advanced: {
    database: {
      generateId: "uuid",
    },
  },
  secret: env.BETTER_AUTH_SECRET ?? env.JWT_ACCESS_SECRET,
  baseURL: env.BETTER_AUTH_URL ?? env.PUBLIC_APP_URL,
  basePath: "/api/auth",
  trustedOrigins: collectTrustedOrigins(),
  emailAndPassword: {
    enabled: true,
  },
  plugins: [nextCookies()],
});
