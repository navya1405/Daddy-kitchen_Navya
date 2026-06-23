import type { SeedAuthUser, SeedMarket, SeedOutlet } from "./types";

export const MARKET_OUTLET_SEEDS: Record<SeedMarket, SeedOutlet[]> = {
  UK: [
    {
      code: "uk-outlet-1",
      name: "Daddy's Kitchen London Central",
      city: "London",
      address: "22 Baker Street, London",
      postalCode: "NW1 6XE",
      timezone: "Europe/London",
      phone: "+44 20 7946 1020",
      email: "london-central@daddyskitchen.com",
      latitude: 51.523767,
      longitude: -0.158555,
      defaultDeliveryRadiusKm: 5,
      deliveryFeeMinor: 299,
      minimumOrderMinor: 1500,
      estimatedMinutes: 28,
      postalZones: [
        { code: "NW1 6XE", name: "Marylebone" },
        { code: "W1U 6PZ", name: "Marylebone High Street" },
        { code: "W1H 7EJ", name: "Portman Square" },
        { code: "NW1 5LA", name: "Regent's Park" },
      ],
    },
    {
      code: "uk-outlet-2",
      name: "Daddy's Kitchen Birmingham",
      city: "Birmingham",
      address: "48 New Street, Birmingham",
      postalCode: "B2 4QQ",
      timezone: "Europe/London",
      phone: "+44 121 314 2048",
      email: "birmingham@daddyskitchen.com",
      latitude: 52.478134,
      longitude: -1.89862,
      defaultDeliveryRadiusKm: 6,
      deliveryFeeMinor: 249,
      minimumOrderMinor: 1400,
      estimatedMinutes: 31,
      postalZones: [
        { code: "B2 4QQ", name: "New Street" },
        { code: "B1 1BD", name: "Mailbox" },
        { code: "B3 3DH", name: "Colmore Row" },
        { code: "B5 4BU", name: "Bullring" },
      ],
    },
  ],
  IN: [
    {
      code: "in-outlet-1",
      name: "Daddy's Kitchen Bengaluru",
      city: "Bengaluru",
      address: "12 MG Road, Bengaluru",
      postalCode: "560001",
      timezone: "Asia/Kolkata",
      phone: "+91 80 4567 2201",
      email: "bengaluru@daddyskitchen.com",
      latitude: 12.975526,
      longitude: 77.606308,
      defaultDeliveryRadiusKm: 8,
      deliveryFeeMinor: 3500,
      minimumOrderMinor: 15000,
      estimatedMinutes: 33,
      postalZones: [
        { code: "560001", name: "MG Road" },
        { code: "560025", name: "Richmond Town" },
        { code: "560042", name: "Ulsoor" },
        { code: "560008", name: "Indiranagar" },
      ],
    },
    {
      code: "in-outlet-2",
      name: "Daddy's Kitchen Kochi",
      city: "Kochi",
      address: "18 MG Road, Kochi",
      postalCode: "682016",
      timezone: "Asia/Kolkata",
      phone: "+91 484 401 9920",
      email: "kochi@daddyskitchen.com",
      latitude: 9.97287,
      longitude: 76.285923,
      defaultDeliveryRadiusKm: 7,
      deliveryFeeMinor: 3000,
      minimumOrderMinor: 12000,
      estimatedMinutes: 29,
      postalZones: [
        { code: "682016", name: "MG Road Kochi" },
        { code: "682011", name: "Ernakulam South" },
        { code: "682018", name: "Kaloor" },
        { code: "682020", name: "Kadavanthra" },
      ],
    },
  ],
};

const seededPassword = process.env.SEED_PASSWORD ?? "something";

export const SEEDED_AUTH_USERS: {
  superAdmin: SeedAuthUser;
  outletAdminByMarket: Record<SeedMarket, SeedAuthUser>;
  kitchenStaffByMarket: Record<SeedMarket, SeedAuthUser[]>;
  counterStaffByMarket: Record<SeedMarket, SeedAuthUser[]>;
  deliveryStaffByMarket: Record<SeedMarket, SeedAuthUser[]>;
} = {
  superAdmin: {
    name: "Daddy's Kitchen Super Admin",
    email: "superadmin@daddyskitchen.com",
    password: seededPassword,
  },
  outletAdminByMarket: {
    UK: {
      name: "Daddy's Kitchen UK Outlet Admin",
      email: "admin@daddyskitchen.com",
      password: seededPassword,
    },
    IN: {
      name: "Daddy's Kitchen IN Outlet Admin",
      email: "admin@daddyskitchen.com",
      password: seededPassword,
    },
  },
  kitchenStaffByMarket: {
    UK: [
      {
        name: "Daddy's Kitchen UK Kitchen Staff 1",
        email: "kds1@daddyskitchen.com",
        password: seededPassword,
      },
      {
        name: "Daddy's Kitchen UK Kitchen Staff 2",
        email: "kds2@daddyskitchen.com",
        password: seededPassword,
      },
    ],
    IN: [
      {
        name: "Daddy's Kitchen IN Kitchen Staff 1",
        email: "kds1@daddyskitchen.com",
        password: seededPassword,
      },
      {
        name: "Daddy's Kitchen IN Kitchen Staff 2",
        email: "kds2@daddyskitchen.com",
        password: seededPassword,
      },
    ],
  },
  counterStaffByMarket: {
    UK: [
      {
        name: "Daddy's Kitchen UK Counter Staff 1",
        email: "counter1@daddyskitchen.com",
        password: seededPassword,
      },
      {
        name: "Daddy's Kitchen UK Counter Staff 2",
        email: "counter2@daddyskitchen.com",
        password: seededPassword,
      },
    ],
    IN: [
      {
        name: "Daddy's Kitchen IN Counter Staff 1",
        email: "counter1@daddyskitchen.com",
        password: seededPassword,
      },
      {
        name: "Daddy's Kitchen IN Counter Staff 2",
        email: "counter2@daddyskitchen.com",
        password: seededPassword,
      },
    ],
  },
  deliveryStaffByMarket: {
    UK: [
      {
        name: "Daddy's Kitchen UK Delivery Partner 1",
        email: "delivery1@daddyskitchen.com",
        password: seededPassword,
      },
    ],
    IN: [
      {
        name: "Daddy's Kitchen IN Delivery Partner 1",
        email: "delivery1@daddyskitchen.com",
        password: seededPassword,
      },
    ],
  },
};
