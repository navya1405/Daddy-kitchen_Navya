import {
  isOutletPaymentMethodAllowed,
  type OutletPaymentSettings,
  type PublicFulfillmentType,
  type PublicOrderPaymentMethod,
} from "@repo/shared";

import { ValidationError } from "@/errors/validation-error.js";

export function isPaymentMethodAllowed(input: {
  settings: OutletPaymentSettings;
  method: PublicOrderPaymentMethod;
  fulfillmentType: PublicFulfillmentType;
  isGuest: boolean;
}) {
  return isOutletPaymentMethodAllowed(input);
}

export function assertPaymentMethodAllowed(input: {
  settings: OutletPaymentSettings;
  method: PublicOrderPaymentMethod;
  fulfillmentType: PublicFulfillmentType;
  isGuest: boolean;
}) {
  if (isPaymentMethodAllowed(input)) return;

  throw new ValidationError(
    "Selected payment method is not available for this checkout.",
    [
      {
        path: "paymentMethod",
        message: "Choose an available payment method for this outlet.",
      },
    ],
  );
}
