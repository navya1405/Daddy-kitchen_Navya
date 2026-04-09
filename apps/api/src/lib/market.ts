import type { Market } from "@repo/shared";

const marketBranchCodePrefix = {
  UK: "uk-",
  IN: "in-",
} as const;

export function getBranchCodePrefix(market: Market) {
  return marketBranchCodePrefix[market];
}

export function isBranchCodeForMarket(branchCode: string, market: Market) {
  return branchCode.startsWith(getBranchCodePrefix(market));
}
