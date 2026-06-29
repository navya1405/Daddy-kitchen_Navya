export type SeedMarket = "UK" | "IN";

export type SeedMockFoodType = "veg" | "non-veg" | "egg";

export type SeedBrand = {
  code: string;
  slug: string;
  name: string;
  description: string;
  logoUrl: string;
  prepLeadTimeMinutes: number;
};

export type SeedMenuItem = {
  id: string;
  name: string;
  description: string;
  priceMinor: number;
  imageUrl: string;
  foodType: SeedMockFoodType;
  dietaryTags?: string[];
  calories?: number;
};

export type SeedMenuCategory = {
  id: string;
  name: string;
  slug: string;
  items: SeedMenuItem[];
};

export type SeedKitchenCatalog = {
  id: string;
  name: string;
  slug: string;
  categories: SeedMenuCategory[];
};

export type SeedOutlet = {
  code: string;
  name: string;
  city: string;
  address: string;
  postalCode: string;
  timezone: string;
  phone: string;
  email: string;
  latitude: number;
  longitude: number;
  defaultDeliveryRadiusKm: number;
  deliveryFeeMinor: number;
  minimumOrderMinor: number;
  estimatedMinutes: number;
  postalZones: Array<{
    code: string;
    name: string;
    feeMinor?: number;
    minimumOrderMinor?: number;
    estimatedMinutes?: number;
  }>;
};

export type SeedAuthUser = {
  name: string;
  email: string;
  password: string;
};
