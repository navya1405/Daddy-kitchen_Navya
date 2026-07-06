/** Mirrors `@repo/shared` field limits used by checkout, account, and admin forms. */
export const FIELD_LIMITS = {
  email: 160,
  phone: 32,
  personName: 120,
  addressLine1: 160,
  addressLine2: 160,
  city: 80,
  locality: 120,
  state: 80,
  postalCode: 24,
  deliveryInstructions: 250,
  addressLabel: 80,
  promoCode: 64,
  categoryName: 60,
  categoryDescription: 500,
  brandName: 120,
  feedbackMessage: 2000,
  cancelReason: 500,
  cancelNotes: 1000,
  giftCardMessage: 500,
  giftCardNote: 500,
  couponCode: 64,
  countryCode: 2,
  otp: 6,
  giftCardDenominations: 20,
  preOrderPublishDates: 120,
  deliveryLandmark: 160,
} as const;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function maxLengthMessage(max: number, label?: string): string {
  return label
    ? `Keep ${label} under ${max} characters.`
    : `Keep this under ${max} characters.`;
}

export function validateRequired(value: string, message: string): string | undefined {
  return value.trim() ? undefined : message;
}

export function validateMinLength(
  value: string,
  min: number,
  message: string,
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.length >= min ? undefined : message;
}

export function validateMaxLength(
  value: string,
  max: number,
  message?: string,
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.length <= max ? undefined : (message ?? maxLengthMessage(max));
}

export function validateTextField(
  value: string,
  options: {
    required?: string;
    min?: number;
    minMessage?: string;
    max?: number;
    maxMessage?: string;
  } = {},
): string | undefined {
  const trimmed = value.trim();
  if (options.required && !trimmed) {
    return options.required;
  }
  if (!trimmed) {
    return undefined;
  }
  if (options.min !== undefined && trimmed.length < options.min) {
    return options.minMessage ?? `Enter at least ${options.min} characters.`;
  }
  if (options.max !== undefined && trimmed.length > options.max) {
    return options.maxMessage ?? maxLengthMessage(options.max);
  }
  return undefined;
}

export function validateOptionalMax(
  value: string,
  max: number,
  maxMessage?: string,
): string | undefined {
  return validateMaxLength(value, max, maxMessage);
}

export function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your email address.";
  if (trimmed.length > FIELD_LIMITS.email) {
    return maxLengthMessage(FIELD_LIMITS.email, "the email");
  }
  if (!EMAIL_PATTERN.test(trimmed)) return "Enter a valid email address.";
  return undefined;
}

export function validatePhone(value: string, minLength = 6): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter a phone number.";
  if (trimmed.length < minLength) return "Enter a valid phone number.";
  if (trimmed.length > FIELD_LIMITS.phone) {
    return maxLengthMessage(FIELD_LIMITS.phone, "the phone number");
  }
  return undefined;
}

export function validateName(value: string, minLength = 2): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your name.";
  if (trimmed.length < minLength) {
    return `Enter at least ${minLength} characters.`;
  }
  if (trimmed.length > FIELD_LIMITS.personName) {
    return maxLengthMessage(FIELD_LIMITS.personName, "the name");
  }
  return undefined;
}

export function validatePasswordMatch(
  password: string,
  confirmPassword: string,
): string | undefined {
  if (!confirmPassword.trim()) return "Confirm your password.";
  if (password !== confirmPassword) return "Passwords do not match.";
  return undefined;
}

export function validateOtp(value: string, length = FIELD_LIMITS.otp): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter the verification code.";
  if (trimmed.length !== length) return `Enter the ${length}-digit code.`;
  return undefined;
}

export function validatePromoCode(
  value: string,
  requiredMessage = "Enter a promo code.",
): string | undefined {
  const base = validateTextField(value, {
    required: requiredMessage,
    min: 2,
    minMessage: "Enter at least 2 characters.",
    max: FIELD_LIMITS.promoCode,
    maxMessage: maxLengthMessage(FIELD_LIMITS.promoCode, "the code"),
  });
  if (base) return base;
  if (!/^[A-Za-z0-9_-]+$/.test(value.trim())) {
    return "Code must use letters, numbers, underscores, or hyphens only.";
  }
  return undefined;
}

export function validatePercentageValue(
  value: string,
  requiredMessage: string,
): string | undefined {
  const required = validateRequired(value, requiredMessage);
  if (required) return required;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0 || num > 100) {
    return "Enter a percentage between 1 and 100.";
  }
  return undefined;
}

export function validateCountryCode(value: string): string | undefined {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) return "Enter a 2-letter country code.";
  if (trimmed.length !== FIELD_LIMITS.countryCode) {
    return "Enter a 2-letter country code.";
  }
  return undefined;
}

export function hasFieldErrors<T extends Record<string, string | undefined>>(
  errors: T,
): boolean {
  return Object.values(errors).some(Boolean);
}

export function clearFieldError<T extends Record<string, string | undefined>>(
  errors: T,
  field: keyof T,
): T {
  if (!errors[field]) return errors;
  return { ...errors, [field]: undefined };
}
