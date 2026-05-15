export type DeliveryAddressDraft = {
  label: string;
  address: string;
  landmark: string;
};

export const EMPTY_DELIVERY_ADDRESS_DRAFT: DeliveryAddressDraft = {
  label: "",
  address: "",
  landmark: "",
};

/** Single search string for geocoding (full address + optional landmark). */
export function deliveryAddressGeocodeQuery(
  draft: DeliveryAddressDraft,
): string {
  const main = draft.address.trim();
  const near = draft.landmark.trim();
  if (!main) return "";
  return near ? `${main}, ${near}` : main;
}

export function validateDeliveryAddressDraft(
  draft: DeliveryAddressDraft,
): string | null {
  if (!draft.label.trim()) {
    return "Add a label — for example Home, Office, or Mum’s flat.";
  }
  if (!draft.address.trim()) {
    return "Add your full address: house, street, area, and postcode.";
  }
  return null;
}
