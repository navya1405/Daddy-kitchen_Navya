import {
  FIELD_LIMITS,
  maxLengthMessage,
  validateCountryCode,
  validateOptionalMax,
  validatePhone,
  validateTextField,
} from "@/lib/form-validation";

export type AccountAddressDraft = {
  label: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  locality: string;
  city: string;
  state: string;
  countryCode: string;
  postalCode: string;
  deliveryInstructions: string;
  isDefault: boolean;
};

export type AccountAddressFieldErrors = Partial<
  Record<keyof AccountAddressDraft, string>
>;

export function emptyAccountAddressDraft(market: "UK" | "IN"): AccountAddressDraft {
  return {
    label: "",
    recipientName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    locality: "",
    city: "",
    state: "",
    countryCode: market === "UK" ? "GB" : "IN",
    postalCode: "",
    deliveryInstructions: "",
    isDefault: false,
  };
}

export function validateAccountAddressDraft(
  draft: AccountAddressDraft,
): AccountAddressFieldErrors {
  const errors: AccountAddressFieldErrors = {};

  errors.label = validateTextField(draft.label, {
    required: "Enter a label — for example Home or Office.",
    max: FIELD_LIMITS.addressLabel,
    maxMessage: maxLengthMessage(FIELD_LIMITS.addressLabel, "the label"),
  });
  errors.recipientName = validateTextField(draft.recipientName, {
    required: "Enter the recipient name.",
    min: 2,
    minMessage: "Enter the recipient name.",
    max: FIELD_LIMITS.personName,
    maxMessage: maxLengthMessage(FIELD_LIMITS.personName, "the recipient name"),
  });
  if (draft.phone.trim()) {
    errors.phone = validatePhone(draft.phone);
  }
  errors.addressLine1 = validateTextField(draft.addressLine1, {
    required: "Enter address line 1.",
    min: 3,
    minMessage: "Enter address line 1.",
    max: FIELD_LIMITS.addressLine1,
    maxMessage: maxLengthMessage(FIELD_LIMITS.addressLine1, "address line 1"),
  });
  errors.addressLine2 = validateOptionalMax(
    draft.addressLine2,
    FIELD_LIMITS.addressLine2,
    maxLengthMessage(FIELD_LIMITS.addressLine2, "address line 2"),
  );
  errors.locality = validateOptionalMax(
    draft.locality,
    FIELD_LIMITS.locality,
    maxLengthMessage(FIELD_LIMITS.locality, "the locality"),
  );
  errors.city = validateOptionalMax(
    draft.city,
    FIELD_LIMITS.city,
    maxLengthMessage(FIELD_LIMITS.city, "the city"),
  );
  errors.state = validateOptionalMax(
    draft.state,
    FIELD_LIMITS.state,
    maxLengthMessage(FIELD_LIMITS.state, "the state"),
  );
  errors.countryCode = validateCountryCode(draft.countryCode);
  errors.postalCode = validateTextField(draft.postalCode, {
    required: "Enter the postal code.",
    min: 2,
    minMessage: "Enter the postal code.",
    max: FIELD_LIMITS.postalCode,
    maxMessage: maxLengthMessage(FIELD_LIMITS.postalCode, "the postal code"),
  });
  errors.deliveryInstructions = validateOptionalMax(
    draft.deliveryInstructions,
    FIELD_LIMITS.deliveryInstructions,
    maxLengthMessage(
      FIELD_LIMITS.deliveryInstructions,
      "the delivery instructions",
    ),
  );

  return stripEmpty(errors);
}

function stripEmpty(
  errors: AccountAddressFieldErrors,
): AccountAddressFieldErrors {
  const next: AccountAddressFieldErrors = {};
  for (const [key, value] of Object.entries(errors)) {
    if (value) next[key as keyof AccountAddressFieldErrors] = value;
  }
  return next;
}
