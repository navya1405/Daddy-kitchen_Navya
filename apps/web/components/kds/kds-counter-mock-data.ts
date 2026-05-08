/** Counter station mock data — FO handover / collection flow (prototype). */

export type CounterPaymentMethod = "card" | "cash" | "gift";

export type CounterOrderKind = "pickup" | "pre-order";

export type CounterReadyOrder = {
  id: string;
  /** e.g. DK-4820 */
  displayRef: string;
  kind: CounterOrderKind;
  customerName: string;
  readyMinutesAgo: number;
  /** Paid total in GBP minor units when fully paid */
  paidTotalMinor?: number;
  balanceMinor?: number;
  advancePayLabel?: string;
  slotLabel?: string;
  items: { qty: number; name: string }[];
};

export type CounterPreorderRow = {
  id: string;
  displayRef: string;
  customerName: string;
  slotLabel: string;
  paySetup: string;
  paySubtitle: string;
  statusTone: "paid" | "balance" | "preparing";
  balanceMinor?: number;
  advancePayLabel?: string;
};

export const COUNTER_OUTLET_TITLE = "Daddy's Counter – Canary Wharf";

export const COUNTER_PREORDER_STATS = {
  totalToday: 8,
  collected: 3,
  awaiting: 4,
  preparingNote: "1 kitchen preparing",
  balanceDueMinor: 11200,
} as const;

export const COUNTER_READY_ORDERS: CounterReadyOrder[] = [
  {
    id: "cr-1",
    displayRef: "DK-4821",
    kind: "pre-order",
    customerName: "Raj M.",
    readyMinutesAgo: 4,
    balanceMinor: 2400,
    slotLabel: "Pre-order",
    items: [
      { qty: 3, name: "Lamb rogan josh" },
      { qty: 2, name: "Garlic naan" },
      { qty: 1, name: "Dal" },
    ],
  },
  {
    id: "cr-2",
    displayRef: "DK-4824",
    kind: "pre-order",
    customerName: "Nina K.",
    readyMinutesAgo: 10,
    paidTotalMinor: 4200,
    advancePayLabel: "Paid in full",
    items: [
      { qty: 2, name: "Chicken tikka platter" },
      { qty: 1, name: "Pilau rice" },
      { qty: 1, name: "Kulfi" },
    ],
  },
  {
    id: "cr-3",
    displayRef: "DK-4820",
    kind: "pickup",
    customerName: "Emma K.",
    readyMinutesAgo: 2,
    paidTotalMinor: 1850,
    items: [
      { qty: 2, name: "Spicy chicken bowl" },
      { qty: 1, name: "Mango lassi" },
    ],
  },
  {
    id: "cr-4",
    displayRef: "DK-4827",
    kind: "pickup",
    customerName: "Leo T.",
    readyMinutesAgo: 6,
    paidTotalMinor: 3120,
    items: [{ qty: 1, name: "Paneer biryani" }, { qty: 1, name: "Raita" }],
  },
  {
    id: "cr-5",
    displayRef: "DK-4828",
    kind: "pickup",
    customerName: "Sara H.",
    readyMinutesAgo: 1,
    paidTotalMinor: 2299,
    items: [{ qty: 1, name: "Chole bhature" }],
  },
];

export const COUNTER_PREORDER_ROWS: CounterPreorderRow[] = [
  {
    id: "cp-1",
    displayRef: "DK-4801",
    customerName: "Priya S.",
    slotLabel: "Slot 13:00",
    paySetup: "Advance pay",
    paySubtitle: "Paid in full",
    statusTone: "paid",
    advancePayLabel: "Paid",
  },
  {
    id: "cp-2",
    displayRef: "DK-4803",
    customerName: "Anika R.",
    slotLabel: "Slot 13:30",
    paySetup: "Pay-later",
    paySubtitle: "Balance due £46",
    statusTone: "balance",
    balanceMinor: 4600,
  },
  {
    id: "cp-3",
    displayRef: "DK-4807",
    customerName: "Daniel O.",
    slotLabel: "Slot 14:00",
    paySetup: "Advance pay",
    paySubtitle: "Balance £12 on day",
    statusTone: "balance",
    balanceMinor: 1200,
  },
  {
    id: "cp-4",
    displayRef: "DK-4810",
    customerName: "Meera P.",
    slotLabel: "Slot 14:15",
    paySetup: "Pay-later",
    paySubtitle: "Balance £54",
    statusTone: "preparing",
    balanceMinor: 5400,
  },
  {
    id: "cp-5",
    displayRef: "DK-4813",
    customerName: "Kai L.",
    slotLabel: "Slot 14:30",
    paySetup: "Advance pay",
    paySubtitle: "Balance £18 on day",
    statusTone: "preparing",
    balanceMinor: 1800,
  },
];

export function formatGbp(minor: number) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(minor / 100);
}
