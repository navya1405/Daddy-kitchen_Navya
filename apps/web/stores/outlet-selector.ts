"use client";

import { create } from "zustand";

type OutletSelectorState = {
  open: boolean;
  openDialog: () => void;
  closeDialog: () => void;
  setOpen: (open: boolean) => void;
};

export const useOutletSelectorStore = create<OutletSelectorState>((set) => ({
  open: false,
  openDialog: () => set({ open: true }),
  closeDialog: () => set({ open: false }),
  setOpen: (open) => set({ open }),
}));
