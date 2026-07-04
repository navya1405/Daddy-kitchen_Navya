import { prismaAdapter } from "@better-auth/prisma-adapter";
import { readEnv } from "@repo/config";
import { prisma } from "@repo/db";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { emailOTP } from "better-auth/plugins";

import {
  notifyAuthOtp,
  notifyWelcomeEmail,
} from "@/modules/notifications/notification-events.js";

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
  emailVerification: {
    // Create a session as soon as the sign-up OTP is verified so the user lands
    // signed in on the callback URL instead of being bounced back to sign in.
    autoSignInAfterVerification: true,
  },
  databaseHooks: {
    user: {
      create: {
        // Fire a "welcome to Daddy's Kitchen" email the moment the account row
        // is created (alongside the sign-up verification OTP). notifyWelcomeEmail
        // is idempotent per user id and swallows its own failures, so a mail
        // problem can never fail account creation.
        after: async (user) => {
          await notifyWelcomeEmail({
            userId: user.id,
            email: user.email,
            name: user.name ?? null,
          });
        },
      },
    },
  },
  hooks: {
    // On password sign-in and password-reset requests, surface a distinct
    // `USER_NOT_FOUND` code when no (non-deleted) account exists for the email.
    // Better Auth's default is to succeed silently (reset) or return a generic
    // "invalid email or password" (sign-in) to avoid account enumeration; this
    // is a deliberate product decision to trade that protection for a clearer
    // "no account — please sign up" experience.
    before: createAuthMiddleware(async (ctx) => {
      const guardedPaths = ["/sign-in/email", "/forget-password/email-otp"];
      if (!guardedPaths.includes(ctx.path)) {
        return;
      }

      const email = String(ctx.body?.email ?? "")
        .trim()
        .toLowerCase();
      if (!email) {
        return;
      }

      const existing = await prisma.user.findFirst({
        where: { email, deletedAt: null },
        select: { id: true },
      });

      if (!existing) {
        throw new APIError("UNAUTHORIZED", {
          code: "USER_NOT_FOUND",
          message: "No account found for this email.",
        });
      }
    }),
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
