import { z } from "zod";

import {
  PublicOrderDetailDtoSchema,
  PublicOrderPreOrderSummaryDtoSchema,
  publicCustomerOrderStatusSchema,
} from "./checkout";
import { publicFulfillmentTypeSchema } from "./catalog";
import { OrderRefundLineDtoSchema } from "./payment";

const nullableTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((value) => (value === "" ? null : value));

export const AccountOrderSummaryDtoSchema = z.object({
  publicId: z.string(),
  status: publicCustomerOrderStatusSchema,
  fulfillmentType: publicFulfillmentTypeSchema.extract(["delivery", "pickup"]),
  outlet: z.object({
    id: z.uuid(),
    code: z.string(),
    name: z.string(),
    city: z.string().nullable(),
  }),
  itemCount: z.number().int().nonnegative(),
  currencyCode: z.string(),
  totalMinor: z.number().int().nonnegative(),
  paidMinor: z.number().int().nonnegative(),
  balanceDueMinor: z.number().int().nonnegative(),
  placedAt: z.string().datetime(),
  prepEtaMinutes: z.number().int().positive().nullable(),
  preOrder: PublicOrderPreOrderSummaryDtoSchema.nullable(),
});

export const AccountRefundListDtoSchema = z.object({
  refunds: z.array(OrderRefundLineDtoSchema),
});

export const AccountOrderListDtoSchema = z.object({
  orders: z.array(AccountOrderSummaryDtoSchema),
});

export const AccountOrderDetailDtoSchema = PublicOrderDetailDtoSchema.extend({
  savedAddressId: z.uuid().nullable(),
});

export const AccountProfileDtoSchema = z.object({
  user: z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.email(),
  }),
  customer: z.object({
    phone: z.string().nullable(),
    preferredRegionCode: z.string().nullable(),
    marketingOptIn: z.boolean(),
    lastOrderAt: z.string().datetime().nullable(),
  }),
});

export const AccountProfileUpdateRequestSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: nullableTrimmedString(32),
  preferredRegionCode: nullableTrimmedString(32),
  marketingOptIn: z.boolean().optional(),
});

export const AccountSavedAddressDtoSchema = z.object({
  id: z.uuid(),
  label: z.string(),
  recipientName: z.string(),
  phone: z.string().nullable(),
  addressLine1: z.string(),
  addressLine2: z.string().nullable(),
  locality: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  countryCode: z.string(),
  postalCode: z.string(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  deliveryInstructions: z.string().nullable(),
  isDefault: z.boolean(),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const AccountSavedAddressListDtoSchema = z.object({
  addresses: z.array(AccountSavedAddressDtoSchema),
});

const savedAddressWriteShape = {
  label: z.string().trim().min(1).max(80),
  recipientName: z.string().trim().min(2).max(120),
  phone: nullableTrimmedString(32),
  addressLine1: z.string().trim().min(3).max(160),
  addressLine2: nullableTrimmedString(160),
  locality: nullableTrimmedString(120),
  city: nullableTrimmedString(80),
  state: nullableTrimmedString(80),
  countryCode: z.string().trim().length(2).toUpperCase(),
  postalCode: z.string().trim().min(2).max(24),
  latitude: z.number().gte(-90).lte(90).nullable().optional(),
  longitude: z.number().gte(-180).lte(180).nullable().optional(),
  deliveryInstructions: nullableTrimmedString(250),
  isDefault: z.boolean().optional(),
} as const;

function validateCoordinatePair(
  input: { latitude?: number | null; longitude?: number | null },
  context: z.RefinementCtx,
) {
  const hasLatitude = typeof input.latitude === "number";
  const hasLongitude = typeof input.longitude === "number";

  if (hasLatitude !== hasLongitude) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message:
        "Both latitude and longitude are required when using coordinates.",
      path: [hasLatitude ? "longitude" : "latitude"],
    });
  }
}

export const AccountSavedAddressCreateRequestSchema = z
  .object(savedAddressWriteShape)
  .superRefine(validateCoordinatePair);

export const AccountSavedAddressUpdateRequestSchema = z
  .object({
    ...savedAddressWriteShape,
    label: savedAddressWriteShape.label.optional(),
    recipientName: savedAddressWriteShape.recipientName.optional(),
    addressLine1: savedAddressWriteShape.addressLine1.optional(),
    countryCode: savedAddressWriteShape.countryCode.optional(),
    postalCode: savedAddressWriteShape.postalCode.optional(),
  })
  .superRefine(validateCoordinatePair);

export const accountSavedAddressIdParamsSchema = z.object({ id: z.uuid() });
export const accountOrderParamsSchema = z.object({
  publicId: z.string().min(1),
});

export type AccountOrderSummaryDto = z.infer<
  typeof AccountOrderSummaryDtoSchema
>;
export type AccountOrderListDto = z.infer<typeof AccountOrderListDtoSchema>;
export type AccountOrderDetailDto = z.infer<typeof AccountOrderDetailDtoSchema>;
export type AccountRefundListDto = z.infer<typeof AccountRefundListDtoSchema>;
export type AccountProfileDto = z.infer<typeof AccountProfileDtoSchema>;
export type AccountProfileUpdateRequest = z.infer<
  typeof AccountProfileUpdateRequestSchema
>;
export type AccountSavedAddressDto = z.infer<
  typeof AccountSavedAddressDtoSchema
>;
export type AccountSavedAddressListDto = z.infer<
  typeof AccountSavedAddressListDtoSchema
>;
export type AccountSavedAddressCreateRequest = z.infer<
  typeof AccountSavedAddressCreateRequestSchema
>;
export type AccountSavedAddressUpdateRequest = z.infer<
  typeof AccountSavedAddressUpdateRequestSchema
>;
export type AccountSavedAddressIdParams = z.infer<
  typeof accountSavedAddressIdParamsSchema
>;
export type AccountOrderParams = z.infer<typeof accountOrderParamsSchema>;
