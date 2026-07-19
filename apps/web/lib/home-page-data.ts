import { cache } from "react";

import type { PublicQuickMode } from "@/lib/public-quick-mode";
import { parsePublicQuickMode } from "@/lib/public-quick-mode";
import { isValidPreorderDateParam } from "@/lib/pre-order-schedule";
import {
  fetchActiveOutlets,
  fetchOutletHome,
  fetchPreorderHome,
  resolvePublicCatalogOptions,
  type FetchOutletHomeOptions,
} from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { readSelectedOutletCookie } from "@/lib/storage/selected-outlet-server";

export type HomeSearchParams = {
  quick?: string;
  mode?: string;
  orderTiming?: string;
  date?: string;
  slot?: string;
  preOrderMode?: string;
};

export type HomePageContext = {
  runtime: Awaited<ReturnType<typeof getRequestRuntimeConfig>>;
  raw: HomeSearchParams;
  quickMode: PublicQuickMode;
  isPreorder: boolean;
  selectedPreorderDate: string | null;
  selectedPreorderSlot: string | null;
  selectedPreOrderMode: "advance" | "pay_later";
  catalogOptions: FetchOutletHomeOptions;
  outlets: Awaited<ReturnType<typeof fetchActiveOutlets>>;
  defaultOutletCode: string | null;
  outletName: string;
};

export const loadHomePageContext = cache(
  async (searchParams: Promise<HomeSearchParams>): Promise<HomePageContext> => {
    const [runtime, raw, persistedCode] = await Promise.all([
      getRequestRuntimeConfig(),
      searchParams,
      readSelectedOutletCookie(),
    ]);
    const quickMode = parsePublicQuickMode(raw.mode ?? raw.quick);
    const isPreorder = quickMode === "pre-order";
    const selectedPreorderDate =
      isPreorder &&
      raw.date &&
      isValidPreorderDateParam(raw.date, runtime.market.timezone, Date.now())
        ? raw.date
        : null;
    const selectedPreorderSlot =
      isPreorder && selectedPreorderDate ? raw.slot?.trim() || null : null;
    const selectedPreOrderMode =
      raw.preOrderMode === "pay_later" ? "pay_later" : "advance";

    const catalogOptions: FetchOutletHomeOptions =
      quickMode === "pre-order"
        ? {
            orderTiming: "pre_order",
            preOrderMode: selectedPreOrderMode,
            ...(selectedPreorderDate ? { date: selectedPreorderDate } : {}),
            ...(selectedPreorderSlot ? { slot: selectedPreorderSlot } : {}),
          }
        : resolvePublicCatalogOptions(
            { mode: raw.mode, quick: raw.quick, orderTiming: raw.orderTiming },
            runtime.market.timezone,
          );

    const outlets = await fetchActiveOutlets(runtime);
    const selectedOutlet = persistedCode
      ? (outlets.find((outlet) => outlet.code === persistedCode) ?? null)
      : null;

    return {
      runtime,
      raw,
      quickMode,
      isPreorder,
      selectedPreorderDate,
      selectedPreorderSlot,
      selectedPreOrderMode,
      catalogOptions,
      outlets,
      defaultOutletCode: selectedOutlet?.code ?? null,
      outletName: selectedOutlet?.name ?? "",
    };
  },
);

export const loadHomeHeroData = cache(
  async (searchParams: Promise<HomeSearchParams>) => {
    const ctx = await loadHomePageContext(searchParams);
    const { runtime, defaultOutletCode, isPreorder, catalogOptions } = ctx;

    if (!defaultOutletCode) {
      return { ...ctx, preorderHome: null, catalogHome: null };
    }

    if (isPreorder) {
      const preorderHome = await fetchPreorderHome(
        runtime,
        defaultOutletCode,
        catalogOptions,
      );
      return { ...ctx, preorderHome, catalogHome: null };
    }

    const catalogHome = await fetchOutletHome(
      runtime,
      defaultOutletCode,
      catalogOptions,
    );
    return { ...ctx, preorderHome: null, catalogHome };
  },
);

export const loadHomeCatalogData = cache(
  async (searchParams: Promise<HomeSearchParams>) => {
    const ctx = await loadHomePageContext(searchParams);
    const { runtime, defaultOutletCode, isPreorder, catalogOptions } = ctx;

    if (!defaultOutletCode) {
      return {
        ...ctx,
        preorderHome: null,
        catalogHome: null,
        home: null,
      };
    }

    if (isPreorder) {
      const preorderHome = await fetchPreorderHome(
        runtime,
        defaultOutletCode,
        catalogOptions,
      );
      return {
        ...ctx,
        preorderHome,
        catalogHome: null,
        home: preorderHome,
      };
    }

    const catalogHome = await fetchOutletHome(
      runtime,
      defaultOutletCode,
      catalogOptions,
    );
    return { ...ctx, preorderHome: null, catalogHome, home: catalogHome };
  },
);
