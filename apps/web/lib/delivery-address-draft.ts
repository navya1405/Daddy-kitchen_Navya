import {
  FIELD_LIMITS,
  maxLengthMessage,
  validateOptionalMax,
  validateTextField,
} from "@/lib/form-validation";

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
  const errors = validateDeliveryAddressDraftFields(draft);
  return errors.label ?? errors.address ?? errors.landmark ?? null;
}

export type DeliveryAddressFieldErrors = Partial<
  Record<keyof DeliveryAddressDraft, string>
>;

export function validateDeliveryAddressDraftFields(
  draft: DeliveryAddressDraft,
): DeliveryAddressFieldErrors {
  const errors: DeliveryAddressFieldErrors = {};

  errors.label = validateTextField(draft.label, {
    required: "Add a label — for example Home, Office, or Mum's flat.",
    max: FIELD_LIMITS.addressLabel,
    maxMessage: maxLengthMessage(FIELD_LIMITS.addressLabel, "the label"),
  });
  errors.address = validateTextField(draft.address, {
    required: "Add your full address: house, street, area, and postcode.",
    max: FIELD_LIMITS.addressLine1,
    maxMessage: maxLengthMessage(FIELD_LIMITS.addressLine1, "the address"),
  });
  errors.landmark = validateOptionalMax(
    draft.landmark,
    FIELD_LIMITS.deliveryLandmark,
    maxLengthMessage(FIELD_LIMITS.deliveryLandmark, "the landmark"),
  );

  return stripEmpty(errors);
}

function stripEmpty(
  errors: DeliveryAddressFieldErrors,
): DeliveryAddressFieldErrors {
  const next: DeliveryAddressFieldErrors = {};
  for (const [key, value] of Object.entries(errors)) {
    if (value) next[key as keyof DeliveryAddressFieldErrors] = value;
  }
  return next;
}
