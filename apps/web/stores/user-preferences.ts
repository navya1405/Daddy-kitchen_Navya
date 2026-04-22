import { create } from "zustand";
import { persist } from "zustand/middleware";

export type DietaryFilter = "all" | "veg" | "non-veg";

export interface SavedAddress {
  id: string;
  label: string;
  address: string;
  landmark?: string;
  lat?: number;
  lng?: number;
}

interface PreferencesStore {
  dietaryFilter: DietaryFilter;
  selectedAddress: SavedAddress | null;
  recentSearches: string[];
  recentOutlets: string[];

  setDietaryFilter: (filter: DietaryFilter) => void;
  setSelectedAddress: (address: SavedAddress | null) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  addRecentOutlet: (outletCode: string) => void;
}

export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set) => ({
      dietaryFilter: "all",
      selectedAddress: null,
      recentSearches: [],
      recentOutlets: [],

      setDietaryFilter: (filter) => set({ dietaryFilter: filter }),

      setSelectedAddress: (address) => set({ selectedAddress: address }),

      addRecentSearch: (query) =>
        set((state) => ({
          recentSearches: [
            query,
            ...state.recentSearches.filter((s) => s !== query),
          ].slice(0, 10),
        })),

      clearRecentSearches: () => set({ recentSearches: [] }),

      addRecentOutlet: (outletCode) =>
        set((state) => ({
          recentOutlets: [
            outletCode,
            ...state.recentOutlets.filter((o) => o !== outletCode),
          ].slice(0, 5),
        })),
    }),
    { name: "dk-preferences" }
  )
);
