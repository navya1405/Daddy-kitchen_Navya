import {
  FIELD_LIMITS,
  maxLengthMessage,
  validateEmail,
  validateName,
  validateOptionalMax,
  validatePhone,
  validateTextField,
} from "@/lib/form-validation";

export type CheckoutFieldErrors = {
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  savedAddress?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  postalCode?: string;
  deliveryInstructions?: string;
};

type ValidateCheckoutFieldsInput = {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  fulfillmentType: "delivery" | "pickup";
  isAuthenticated: boolean;
  savedAddressesCount: number;
  selectedSavedAddressId: string | null;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postalCode: string;
  deliveryInstructions: string;
};

export function validateCheckoutFields(
  input: ValidateCheckoutFieldsInput,
): CheckoutFieldErrors {
  const errors: CheckoutFieldErrors = {};

  errors.customerName = validateName(input.customerName);
  errors.customerPhone = validatePhone(input.customerPhone);
  errors.customerEmail = validateEmail(input.customerEmail);

  if (input.fulfillmentType !== "delivery") {
    return stripEmpty(errors);
  }

  const usingSavedAddress = Boolean(input.selectedSavedAddressId);
  const enteringManualAddress = !usingSavedAddress;

  if (
    input.isAuthenticated &&
    input.savedAddressesCount > 0 &&
    !usingSavedAddress &&
    !hasManualAddress(input)
  ) {
    errors.savedAddress =
      "Select a saved address or add a new delivery address.";
  }

  if (enteringManualAddress) {
    errors.addressLine1 = validateTextField(input.addressLine1, {
      required: "Enter your street address.",
      min: 3,
      minMessage: "Enter your street address (at least 3 characters).",
      max: FIELD_LIMITS.addressLine1,
      maxMessage: maxLengthMessage(FIELD_LIMITS.addressLine1, "the street address"),
    });
    errors.addressLine2 = validateOptionalMax(
      input.addressLine2,
      FIELD_LIMITS.addressLine2,
      maxLengthMessage(FIELD_LIMITS.addressLine2, "address line 2"),
    );
    errors.city = validateTextField(input.city, {
      required: "Enter your city.",
      min: 2,
      minMessage: "Enter your city.",
      max: FIELD_LIMITS.city,
      maxMessage: maxLengthMessage(FIELD_LIMITS.city, "the city"),
    });
    errors.postalCode = validateTextField(input.postalCode, {
      required: "Enter your postal code.",
      min: 2,
      minMessage: "Enter your postal code.",
      max: FIELD_LIMITS.postalCode,
      maxMessage: maxLengthMessage(FIELD_LIMITS.postalCode, "the postal code"),
    });
    errors.deliveryInstructions = validateOptionalMax(
      input.deliveryInstructions,
      FIELD_LIMITS.deliveryInstructions,
      maxLengthMessage(
        FIELD_LIMITS.deliveryInstructions,
        "the delivery instructions",
      ),
    );
  }

  return stripEmpty(errors);
}

function hasManualAddress(input: ValidateCheckoutFieldsInput) {
  return (
    input.addressLine1.trim().length >= 3 &&
    input.addressLine1.trim().length <= FIELD_LIMITS.addressLine1 &&
    input.city.trim().length >= 2 &&
    input.city.trim().length <= FIELD_LIMITS.city &&
    input.postalCode.trim().length >= 2 &&
    input.postalCode.trim().length <= FIELD_LIMITS.postalCode
  );
}

function stripEmpty(errors: CheckoutFieldErrors): CheckoutFieldErrors {
  const next: CheckoutFieldErrors = {};
  for (const [key, value] of Object.entries(errors)) {
    if (value) next[key as keyof CheckoutFieldErrors] = value;
  }
  return next;
}
