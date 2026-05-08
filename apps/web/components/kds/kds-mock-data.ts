/** Mock data for Kitchen Display System UI — replaces live API until wired. */

export type KdsTiming = "instant" | "pre-order";

export type KdsFulfillmentChannel = "delivery" | "pickup" | "walk-in";

export type KdsCategory =
  | "all"
  | "bites"
  | "treat"
  | "diet"
  | "bowls"
  | "weekend"
  | "indian";

export type KdsIncomingOrder = {
  id: string;
  displayRef: string;
  timing: KdsTiming;
  channel: KdsFulfillmentChannel;
  categories: Exclude<KdsCategory, "all">[];
  items: { qty: number; name: string }[];
  receivedMinutesAgo: number;
};

export type KdsQueueOrder = {
  id: string;
  displayRef: string;
  sequence: number;
  timing: KdsTiming;
  channel: KdsFulfillmentChannel;
  categories: Exclude<KdsCategory, "all">[];
  items: { qty: number; name: string }[];
  waitingSeconds: number;
};

export type KdsAmendmentHint = {
  label: string;
  was: string;
  now: string;
};

export type KdsActiveOrder = {
  id: string;
  displayRef: string;
  timing: KdsTiming;
  channel: KdsFulfillmentChannel;
  categories: Exclude<KdsCategory, "all">[];
  items: {
    qty: number;
    name: string;
    note?: string;
    amended?: KdsAmendmentHint;
  }[];
  specialInstructions?: string;
  /** Elapsed preparation seconds (updated live in UI). */
  elapsedPrepSeconds: number;
  urgency: "green" | "orange" | "red";
  amendedBadge?: boolean;
  /** Expanded detail only */
  fulfilmentDetail?: {
    typeLabel: string;
    table?: string;
    guests?: number;
  };
  amendmentHistory?: { time: string; text: string; tone: "muted" | "purple" | "accent" }[];
};

export type KdsCompletedRow = {
  id: string;
  displayRef: string;
  itemsSummary: string;
  fulfilment: string;
  acceptedTime: string;
  readyTime: string;
  elapsedLabel: string;
};

export type KdsPreorderCard = {
  id: string;
  displayRef: string;
  customerName: string;
  items: { qty: number; name: string }[];
};

export type KdsPreorderSlot = {
  label: string;
  coversConfirmed: number;
  orders: KdsPreorderCard[];
};

export type KdsDeliveryPartner = {
  id: string;
  name: string;
  partnerCode: string;
  etaMinutes: number;
  initial: string;
};

export const KDS_DISPLAY = {
  brandLine: "Daddy's Kitchen — Canary Wharf",
  outletLine: "Canary Wharf · Kitchen",
  stationName: "Kitchen",
} as const;

export const KDS_CANT_FULFIL_REASONS = [
  "Out of stock",
  "Ingredient unavailable",
  "Kitchen capacity",
  "Technical issue",
] as const;

export function formatOrderRef(ref: string) {
  return ref.startsWith("#") ? ref : `#${ref}`;
}

export function itemLineSummary(items: { qty: number; name: string }[]) {
  return items.map((i) => `${i.qty}× ${i.name}`).join(" · ");
}

export const MOCK_DELIVERY_PARTNERS: KdsDeliveryPartner[] = [
  {
    id: "p1",
    name: "Arjun Patel",
    partnerCode: "DL-04",
    etaMinutes: 5,
    initial: "A",
  },
  {
    id: "p2",
    name: "Kezia Osei",
    partnerCode: "DL-07",
    etaMinutes: 8,
    initial: "K",
  },
  {
    id: "p3",
    name: "Marco Rossi",
    partnerCode: "DL-02",
    etaMinutes: 12,
    initial: "M",
  },
];

export const MOCK_INCOMING: KdsIncomingOrder[] = [
  {
    id: "inc-4825",
    displayRef: "DK-4825",
    timing: "instant",
    channel: "delivery",
    categories: ["bites", "indian"],
    items: [
      { qty: 2, name: "Spicy Chicken Bowl" },
      { qty: 1, name: "Mango Lassi" },
      { qty: 1, name: "Garlic Naan" },
    ],
    receivedMinutesAgo: 1,
  },
  {
    id: "inc-4826",
    displayRef: "DK-4826",
    timing: "pre-order",
    channel: "pickup",
    categories: ["weekend", "indian"],
    items: [
      { qty: 1, name: "Tandoori Mixed Grill" },
      { qty: 2, name: "Garlic Naan" },
    ],
    receivedMinutesAgo: 2,
  },
  {
    id: "inc-4827",
    displayRef: "DK-4827",
    timing: "instant",
    channel: "walk-in",
    categories: ["bowls"],
    items: [
      { qty: 3, name: "Lamb Rogan Josh" },
      { qty: 2, name: "Rice" },
      { qty: 1, name: "Dal" },
    ],
    receivedMinutesAgo: 3,
  },
  {
    id: "inc-4828",
    displayRef: "DK-4828",
    timing: "instant",
    channel: "delivery",
    categories: ["bites", "indian"],
    items: [
      { qty: 1, name: "Butter Chicken" },
      { qty: 1, name: "Naan" },
      { qty: 1, name: "Lassi" },
    ],
    receivedMinutesAgo: 4,
  },
];

export const MOCK_QUEUE: KdsQueueOrder[] = [
  {
    id: "q-4820",
    displayRef: "DK-4820",
    sequence: 1,
    timing: "instant",
    channel: "delivery",
    categories: ["bites"],
    items: [
      { qty: 2, name: "Spicy Bowl" },
      { qty: 1, name: "Lassi" },
    ],
    waitingSeconds: 45,
  },
  {
    id: "q-4821",
    displayRef: "DK-4821",
    sequence: 2,
    timing: "pre-order",
    channel: "pickup",
    categories: ["weekend"],
    items: [
      { qty: 1, name: "Mixed Grill" },
      { qty: 2, name: "Naan" },
    ],
    waitingSeconds: 72,
  },
  {
    id: "q-4822",
    displayRef: "DK-4822",
    sequence: 3,
    timing: "instant",
    channel: "walk-in",
    categories: ["indian"],
    items: [
      { qty: 3, name: "Rogan Josh" },
      { qty: 2, name: "Rice" },
    ],
    waitingSeconds: 98,
  },
  {
    id: "q-4823",
    displayRef: "DK-4823",
    sequence: 4,
    timing: "instant",
    channel: "delivery",
    categories: ["bites", "indian"],
    items: [
      { qty: 1, name: "Biryani" },
      { qty: 1, name: "Raita" },
    ],
    waitingSeconds: 125,
  },
];

export const MOCK_ACTIVE: KdsActiveOrder[] = [
  {
    id: "act-4815",
    displayRef: "DK-4815",
    timing: "instant",
    channel: "delivery",
    categories: ["bites"],
    elapsedPrepSeconds: 252,
    urgency: "green",
    items: [
      { qty: 2, name: "Butter Chicken" },
      { qty: 1, name: "Garlic Naan" },
      { qty: 2, name: "Basmati Rice" },
      { qty: 1, name: "Mango Lassi" },
    ],
  },
  {
    id: "act-4816",
    displayRef: "DK-4816",
    timing: "instant",
    channel: "walk-in",
    categories: ["indian"],
    elapsedPrepSeconds: 578,
    urgency: "orange",
    amendedBadge: true,
    specialInstructions:
      "Table 7 — Nut allergy on 1 guest (Lamb dish only)",
    fulfilmentDetail: {
      typeLabel: "Walk-in / Take Away",
      table: "Table 7",
      guests: 4,
    },
    amendmentHistory: [
      { time: "14:31", text: "Order placed — 2x Plain Naan", tone: "muted" },
      {
        time: "14:35",
        text: "Naan changed: Plain → Garlic ×3",
        tone: "purple",
      },
      { time: "14:36", text: "Admin notified kitchen staff", tone: "muted" },
    ],
    items: [
      {
        qty: 1,
        name: "Lamb Rogan Josh",
        note: "Extra spicy - no yoghurt",
      },
      { qty: 1, name: "Dal Makhani" },
      {
        qty: 3,
        name: "Garlic Naan",
        amended: {
          label: "AMENDED",
          was: "2x Plain Naan",
          now: "3x Garlic Naan",
        },
      },
      { qty: 1, name: "Raita" },
    ],
  },
  {
    id: "act-4817",
    displayRef: "DK-4817",
    timing: "pre-order",
    channel: "pickup",
    categories: ["weekend"],
    elapsedPrepSeconds: 922,
    urgency: "red",
    items: [
      { qty: 1, name: "Mixed Grill" },
      { qty: 2, name: "Seekh Kebab" },
      { qty: 1, name: "Mint Chutney" },
    ],
  },
  {
    id: "act-4818",
    displayRef: "DK-4818",
    timing: "instant",
    channel: "delivery",
    categories: ["bites", "indian"],
    elapsedPrepSeconds: 125,
    urgency: "green",
    items: [
      { qty: 3, name: "Chicken Biryani" },
      { qty: 2, name: "Raita" },
    ],
  },
];

export const MOCK_COMPLETED: KdsCompletedRow[] = [
  {
    id: "done-4810",
    displayRef: "DK-4810",
    itemsSummary: "2× Butter Chicken, 1× Naan",
    fulfilment: "Counter",
    acceptedTime: "13:52",
    readyTime: "14:02",
    elapsedLabel: "10:08",
  },
  {
    id: "done-4811",
    displayRef: "DK-4811",
    itemsSummary: "1× Lamb Curry, 2× Rice",
    fulfilment: "Delivery",
    acceptedTime: "13:54",
    readyTime: "14:03",
    elapsedLabel: "09:41",
  },
  {
    id: "done-4812",
    displayRef: "DK-4812",
    itemsSummary: "3× Tandoori Platter",
    fulfilment: "Delivery",
    acceptedTime: "13:58",
    readyTime: "14:06",
    elapsedLabel: "08:12",
  },
  {
    id: "done-4813",
    displayRef: "DK-4813",
    itemsSummary: "2× Paneer Tikka",
    fulfilment: "Counter",
    acceptedTime: "14:02",
    readyTime: "14:07",
    elapsedLabel: "05:56",
  },
  {
    id: "done-4814",
    displayRef: "DK-4814",
    itemsSummary: "4× Garlic Naan, 2× Dahl",
    fulfilment: "Waiter #5",
    acceptedTime: "14:06",
    readyTime: "14:09",
    elapsedLabel: "03:52",
  },
  {
    id: "done-4815-done",
    displayRef: "DK-4815-done",
    itemsSummary: "1× Chicken Tikka, 2× Naan",
    fulfilment: "Waiter #7",
    acceptedTime: "14:10",
    readyTime: "14:18",
    elapsedLabel: "08:55",
  },
  {
    id: "done-4816-done",
    displayRef: "DK-4816",
    itemsSummary: "3 * Chef Special Thali",
    fulfilment: "Counter Collection",
    acceptedTime: "14:12",
    readyTime: "14:24",
    elapsedLabel: "12:44",
  },
  {
    id: "done-4817-done",
    displayRef: "DK-4817",
    itemsSummary: "Mixed Grill Feast",
    fulfilment: "Delivery",
    acceptedTime: "13:41",
    readyTime: "13:53",
    elapsedLabel: "12:06",
  },
  {
    id: "done-4818-done",
    displayRef: "DK-4818",
    itemsSummary: "Chicken Biryani combo",
    fulfilment: "Counter",
    acceptedTime: "14:03",
    readyTime: "14:07",
    elapsedLabel: "04:52",
  },
];

export const MOCK_PREORDER_DAY = {
  title: "Pre-Orders for Tomorrow – Sunday 29 March 2026",
  bookedCovers: 23,
} as const;

export const MOCK_PREORDER_SLOTS: KdsPreorderSlot[] = [
  {
    label: "12:00 – 13:00",
    coversConfirmed: 8,
    orders: [
      {
        id: "pr-082",
        displayRef: "DK-P082",
        customerName: "Priya Sharma",
        items: [
          { qty: 2, name: "Butter Chicken" },
          { qty: 3, name: "Garlic Naan" },
          { qty: 2, name: "Mango Lassi" },
        ],
      },
      {
        id: "pr-083",
        displayRef: "DK-P083",
        customerName: "James Wilson",
        items: [
          { qty: 1, name: "Mixed Grill" },
          { qty: 2, name: "Seekh Kebab" },
        ],
      },
      {
        id: "pr-090",
        displayRef: "DK-P090",
        customerName: "Tom Hughes",
        items: [
          { qty: 2, name: "Biryani" },
          { qty: 1, name: "Raita" },
        ],
      },
    ],
  },
  {
    label: "14:00 – 15:00",
    coversConfirmed: 9,
    orders: [
      {
        id: "pr-084",
        displayRef: "DK-P084",
        customerName: "Liu Wei",
        items: [
          { qty: 3, name: "Tandoori Platter" },
          { qty: 3, name: "Basmati Rice" },
        ],
      },
      {
        id: "pr-085",
        displayRef: "DK-P085",
        customerName: "Sarah Lee",
        items: [
          { qty: 2, name: "Lamb Rogan Josh" },
          { qty: 2, name: "Dal Makhani" },
          { qty: 4, name: "Naan" },
        ],
      },
      {
        id: "pr-091",
        displayRef: "DK-P091",
        customerName: "Emma Davies",
        items: [
          { qty: 1, name: "Chicken Korma" },
          { qty: 2, name: "Naan" },
        ],
      },
    ],
  },
  {
    label: "19:00 – 20:00",
    coversConfirmed: 6,
    orders: [
      {
        id: "pr-086",
        displayRef: "DK-P086",
        customerName: "Corp: ABX Ltd",
        items: [
          { qty: 6, name: "Chef's Special Thali" },
          { qty: 6, name: "Basmati Rice" },
          { qty: 6, name: "Naan" },
        ],
      },
    ],
  },
];

/** Demo PIN — any PIN with length ≥ 4 unlocks locally. */

export function isValidDemoPin(pin: string) {
  return /^\d{4,}$/.test(pin.trim());
}

export function slugFromDisplayRef(displayRef: string) {
  return displayRef.replace(/^#/, "").toLowerCase();
}
