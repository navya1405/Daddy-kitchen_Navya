import type { ApiError, ApiSuccess, AuthUser } from "@repo/shared";

export type AdminRuntimeConfig = {
  publicApiUrl: string;
  apiBasePath: string;
  market: string;
  currency: string;
  taxMode: string;
  paymentProvider: string;
};

export type AdminBranch = {
  id: string;
  code: string;
  name: string;
  city: string;
  isActive: boolean;
};

export type AdminSession = {
  accessToken: string;
  tokenType: string;
  user: AuthUser;
};

function withMarketHeaders(runtime: AdminRuntimeConfig, token?: string) {
  return {
    "x-dk-market": runtime.market,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request<T>(
  runtime: AdminRuntimeConfig,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(
    `${runtime.publicApiUrl}${runtime.apiBasePath}${path}`,
    {
      ...init,
      headers: {
        ...withMarketHeaders(runtime),
        ...init?.headers,
      },
    },
  );
  const json = (await response.json()) as ApiSuccess<T> | ApiError;

  if (!response.ok) {
    const error = "error" in json ? json.error : null;
    throw new Error(error?.message ?? "Request failed.");
  }

  return (json as ApiSuccess<T>).data;
}

export async function loginAdmin(
  runtime: AdminRuntimeConfig,
  input: { email: string; password: string },
) {
  return request<AdminSession>(runtime, "/admin/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
}

export async function getAdminMe(runtime: AdminRuntimeConfig, token: string) {
  return request<{ user: AuthUser }>(runtime, "/admin/me", {
    headers: withMarketHeaders(runtime, token),
  });
}

export async function getAdminBranches(
  runtime: AdminRuntimeConfig,
  token: string,
) {
  return request<{ branches: AdminBranch[] }>(runtime, "/admin/branches", {
    headers: withMarketHeaders(runtime, token),
  });
}
