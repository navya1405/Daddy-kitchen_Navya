"use client";

import { create } from "zustand";

export type OutletSelectorOpenOptions = {
  /** Skip automatic device location and open structured address entry. */
  startWithManualAddress?: boolean;
};

type OutletSelectorState = {
  open: boolean;
  startWithManualAddress: boolean;
  openDialog: (options?: OutletSelectorOpenOptions) => void;
  closeDialog: () => void;
  setOpen: (open: boolean) => void;
};

export const useOutletSelectorStore = create<OutletSelectorState>((set) => ({
  open: false,
  startWithManualAddress: false,
  openDialog: (options) =>
    set({
      open: true,
      startWithManualAddress: Boolean(options?.startWithManualAddress),
    }),
  closeDialog: () => set({ open: false, startWithManualAddress: false }),
  setOpen: (open) =>
    set({
      open,
      ...(!open ? { startWithManualAddress: false } : {}),
    }),
}));
