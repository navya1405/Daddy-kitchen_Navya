import type {
  AccountSavedAddressCreateRequest,
  AccountSavedAddressDto,
  AccountSavedAddressListDto,
  AccountSavedAddressUpdateRequest,
  ApiSuccess,
  Market,
} from "@repo/shared";

import { apiClient } from "@/lib/api/client";

const BASE_PATH = "/account/addresses";

export async function listAccountSavedAddresses(
  market: Market,
): Promise<AccountSavedAddressListDto> {
  const response = await apiClient.get<ApiSuccess<AccountSavedAddressListDto>>(
    BASE_PATH,
    {
      headers: {
        "x-dk-market": market,
      },
    },
  );

  return response.data.data;
}

function marketHeaders(market: Market) {
  return {
    "x-dk-market": market,
  };
}

export async function createAccountSavedAddress({
  market,
  data,
}: {
  market: Market;
  data: AccountSavedAddressCreateRequest;
}): Promise<AccountSavedAddressDto> {
  const response = await apiClient.post<ApiSuccess<AccountSavedAddressDto>>(
    BASE_PATH,
    data,
    { headers: marketHeaders(market) },
  );

  return response.data.data;
}

export async function updateAccountSavedAddress({
  market,
  id,
  data,
}: {
  market: Market;
  id: string;
  data: AccountSavedAddressUpdateRequest;
}): Promise<AccountSavedAddressDto> {
  const response = await apiClient.patch<ApiSuccess<AccountSavedAddressDto>>(
    `${BASE_PATH}/${id}`,
    data,
    { headers: marketHeaders(market) },
  );

  return response.data.data;
}

export async function deleteAccountSavedAddress({
  market,
  id,
}: {
  market: Market;
  id: string;
}): Promise<{ id: string; deleted: true }> {
  const response = await apiClient.delete<
    ApiSuccess<{ id: string; deleted: true }>
  >(`${BASE_PATH}/${id}`, { headers: marketHeaders(market) });

  return response.data.data;
}
