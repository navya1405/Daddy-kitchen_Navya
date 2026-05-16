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
  /** Additional saved delivery spots (local only until accounts sync addresses). */
  savedAddresses: SavedAddress[];
  recentSearches: string[];
  recentOutlets: string[];

  setDietaryFilter: (filter: DietaryFilter) => void;
  setSelectedAddress: (address: SavedAddress | null) => void;
  addSavedAddress: (address: SavedAddress) => void;
  updateSavedAddress: (address: SavedAddress) => void;
  removeSavedAddress: (id: string) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  addRecentOutlet: (outletCode: string) => void;
}

export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set) => ({
      dietaryFilter: "all",
      selectedAddress: null,
      savedAddresses: [],
      recentSearches: [],
      recentOutlets: [],

      setDietaryFilter: (filter) => set({ dietaryFilter: filter }),

      setSelectedAddress: (address) => set({ selectedAddress: address }),

      addSavedAddress: (address) =>
        set((state) => {
          const savedAddresses = Array.isArray(state.savedAddresses)
            ? [...state.savedAddresses]
            : [];
          const index = savedAddresses.findIndex((a) => a.id === address.id);
          if (index >= 0) savedAddresses[index] = address;
          else savedAddresses.push(address);
          return { savedAddresses };
        }),

      updateSavedAddress: (address) =>
        set((state) => {
          const savedAddresses = Array.isArray(state.savedAddresses)
            ? state.savedAddresses
            : [];

          return {
            savedAddresses: savedAddresses.map((a) =>
              a.id === address.id ? address : a,
            ),
          };
        }),

      removeSavedAddress: (id) =>
        set((state) => {
          const savedAddresses = Array.isArray(state.savedAddresses)
            ? state.savedAddresses
            : [];

          return {
            savedAddresses: savedAddresses.filter((a) => a.id !== id),
            selectedAddress:
              state.selectedAddress?.id === id ? null : state.selectedAddress,
          };
        }),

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
    {
      name: "dk-preferences",
      version: 1,
      partialize: (state) => ({
        dietaryFilter: state.dietaryFilter,
        selectedAddress: state.selectedAddress,
        savedAddresses: state.savedAddresses,
        recentSearches: state.recentSearches,
        recentOutlets: state.recentOutlets,
      }),
      migrate: (persisted) => {
        const p =
          (persisted ?? {}) as Partial<
            Pick<
              PreferencesStore,
              | "dietaryFilter"
              | "selectedAddress"
              | "recentSearches"
              | "recentOutlets"
            >
          > & { savedAddresses?: SavedAddress[] };

        const fallbackFromSelected =
          !p.savedAddresses?.length && p.selectedAddress
            ? [p.selectedAddress]
            : [];

        return {
          dietaryFilter: p.dietaryFilter ?? "all",
          selectedAddress: p.selectedAddress ?? null,
          savedAddresses: p.savedAddresses?.length ? p.savedAddresses : fallbackFromSelected,
          recentSearches: p.recentSearches ?? [],
          recentOutlets: p.recentOutlets ?? [],
        };
      },
    },
  ),
);
