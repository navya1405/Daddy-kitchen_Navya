import { createHmac } from "node:crypto";

import type { Market, StaffRole, V0AuthTokenPayload } from "@repo/shared";
import { v0AuthTokenPayloadSchema } from "@repo/shared";

const TOKEN_PREFIX = "v0";

type CreateTokenInput = {
  sub: string;
  tokenType: "admin" | "kds";
  role?: StaffRole;
  branchId?: string | null;
  market: Market;
  ttlMinutes: number;
  secret: string;
};

function toBase64Url(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function fromBase64Url(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signPayload(payloadBase64: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadBase64).digest("base64url");
}

export function createSignedToken(input: CreateTokenInput): string {
  const payload: V0AuthTokenPayload = {
    sub: input.sub,
    tokenType: input.tokenType,
    role: input.role,
    branchId: input.branchId ?? null,
    market: input.market,
    exp: Math.floor(Date.now() / 1000) + input.ttlMinutes * 60,
  };

  const payloadBase64 = toBase64Url(JSON.stringify(payload));
  const signature = signPayload(payloadBase64, input.secret);
  return `${TOKEN_PREFIX}.${payloadBase64}.${signature}`;
}

export function verifySignedToken(
  token: string,
  secret: string,
): V0AuthTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) {
    return null;
  }

  const payloadBase64 = parts[1];
  const signature = parts[2];
  if (!payloadBase64 || !signature) {
    return null;
  }
  if (signPayload(payloadBase64, secret) !== signature) {
    return null;
  }

  try {
    const parsedJson = JSON.parse(fromBase64Url(payloadBase64));
    const payload = v0AuthTokenPayloadSchema.parse(parsedJson);

    if (payload.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
