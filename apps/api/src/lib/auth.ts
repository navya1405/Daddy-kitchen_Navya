import { prismaAdapter } from "@better-auth/prisma-adapter";
import { readEnv } from "@repo/config";
import { prisma } from "@repo/db";
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";

import { notifyAuthOtp } from "@/modules/notifications/notification-events.js";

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
    requireEmailVerification: true,
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 300, // 5 minutes
      allowedAttempts: 3,
      sendVerificationOnSignUp: true,
      overrideDefaultEmailVerification: true, // verify via OTP, not the default link
      storeOTP: "hashed",
      rateLimit: { window: 60, max: 3 },
      async sendVerificationOTP({ email, otp, type }) {
        // type: "sign-in" | "email-verification" | "forget-password" | "change-email"
        // Better Auth's contract is fire-and-forget; notifyAuthOtp records the
        // Notification row and swallows/logs provider failures so the route
        // still returns success and we avoid leaking timing information.
        await notifyAuthOtp({ email, otp, type });
      },
    }),
  ],
});
