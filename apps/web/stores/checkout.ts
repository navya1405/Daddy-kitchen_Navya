import { create } from "zustand";

export type DeliveryMode = "delivery" | "pickup";

export interface AppliedCoupon {
  code: string;
  discountAmount: number;
  discountType: "percentage" | "fixed";
}

interface CheckoutStore {
  deliveryMode: DeliveryMode;
  appliedCoupon: AppliedCoupon | null;
  deliveryInstructions: string;
  scheduledTime: Date | null;

  setDeliveryMode: (mode: DeliveryMode) => void;
  applyCoupon: (coupon: AppliedCoupon) => void;
  removeCoupon: () => void;
  setDeliveryInstructions: (instructions: string) => void;
  setScheduledTime: (time: Date | null) => void;
  reset: () => void;
}

const initialState = {
  deliveryMode: "delivery" as DeliveryMode,
  appliedCoupon: null,
  deliveryInstructions: "",
  scheduledTime: null,
};

export const useCheckoutStore = create<CheckoutStore>((set) => ({
  ...initialState,

  setDeliveryMode: (mode) => set({ deliveryMode: mode }),

  applyCoupon: (coupon) => set({ appliedCoupon: coupon }),

  removeCoupon: () => set({ appliedCoupon: null }),

  setDeliveryInstructions: (instructions) =>
    set({ deliveryInstructions: instructions }),

  setScheduledTime: (time) => set({ scheduledTime: time }),

  reset: () => set(initialState),
}));
