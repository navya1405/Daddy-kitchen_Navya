import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
  AccountSavedAddressCreateRequest,
  AccountSavedAddressUpdateRequest,
  Market,
} from "@repo/shared";

import {
  createAccountSavedAddress,
  deleteAccountSavedAddress,
  listAccountSavedAddresses,
  updateAccountSavedAddress,
} from "@/services/account/addresses.service";

export function accountSavedAddressesKey(market: Market) {
  return ["account", "saved-addresses", market] as const;
}

export function useAccountSavedAddresses(options: {
  market: Market;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: accountSavedAddressesKey(options.market),
    queryFn: () => listAccountSavedAddresses(options.market),
    enabled: options.enabled ?? true,
    staleTime: 60_000,
  });
}

export function useCreateAccountSavedAddress(market: Market) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: AccountSavedAddressCreateRequest) =>
      createAccountSavedAddress({ market, data }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: accountSavedAddressesKey(market),
      });
    },
  });
}

export function useUpdateAccountSavedAddress(market: Market) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: AccountSavedAddressUpdateRequest;
    }) => updateAccountSavedAddress({ market, id, data }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: accountSavedAddressesKey(market),
      });
    },
  });
}

export function useDeleteAccountSavedAddress(market: Market) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAccountSavedAddress({ market, id }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: accountSavedAddressesKey(market),
      });
    },
  });
}
