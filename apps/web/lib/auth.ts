import { readEnv } from "@repo/config";
import { prisma } from "@repo/db";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { emailOTP } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";

import { sendAuthOtpEmail } from "@/lib/auth-otp-email";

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

async function findActiveUserByEmail(email: string) {
  return prisma.user.findFirst({
    where: {
      email: { equals: email, mode: "insensitive" },
      deletedAt: null,
    },
    select: { id: true },
  });
}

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
    sendOnSignUp: false,
    // Create a session as soon as the sign-up OTP is verified so the user lands
    // signed in on the callback URL instead of being bounced back to sign in.
    autoSignInAfterVerification: true,
  },
  hooks: {
    // On sign-up, password sign-in, and password-reset requests, surface
    // product-specific account existence errors for active accounts.
    //
    // For sign-in/reset, Better Auth's default is to avoid account enumeration
    // by succeeding silently (reset) or returning a generic auth error. This is
    // a deliberate product decision to trade that protection for clearer UX.
    // For sign-up, make the check case-insensitive so `Name@x.com` and
    // `name@x.com` cannot be treated as different customer accounts.
    before: createAuthMiddleware(async (ctx) => {
      const guardedPaths = [
        "/sign-up/email",
        "/sign-in/email",
        "/forget-password/email-otp",
      ];
      if (!guardedPaths.includes(ctx.path)) {
        return;
      }

      const email = String(ctx.body?.email ?? "")
        .trim()
        .toLowerCase();
      if (!email) {
        return;
      }

      const existing = await findActiveUserByEmail(email);

      if (ctx.path === "/sign-up/email") {
        if (existing) {
          throw new APIError("BAD_REQUEST", {
            code: "USER_ALREADY_EXISTS",
            message: "An account already exists for this email.",
          });
        }
        return;
      }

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
      expiresIn: 300,
      allowedAttempts: 3,
      sendVerificationOnSignUp: true,
      overrideDefaultEmailVerification: true,
      storeOTP: "hashed",
      rateLimit: { window: 60, max: 3 },
      async sendVerificationOTP({ email, otp, type }) {
        await sendAuthOtpEmail({ email, otp, type });
      },
    }),
    nextCookies(),
  ],
});
