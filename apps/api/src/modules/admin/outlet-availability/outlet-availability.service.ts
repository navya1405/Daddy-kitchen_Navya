import { Prisma, prisma, type Market } from "@repo/db";
import {
  OutletOperatingHoursSchema,
  type AdminOutletAvailabilityDto,
  type AdminUpdateOutletAvailabilityInput,
} from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import { resolveAdminOutletId } from "@/modules/admin/catalog/helpers.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { evaluateOutletAvailability } from "@/modules/outlet-availability/outlet-availability.js";

const select = {
  id: true,
  isActive: true,
  timezone: true,
  operatingHours: true,
  orderingOverride: true,
  orderingOverrideUntil: true,
  orderingOverrideReason: true,
} as const;

function toDto(
  outlet: Awaited<ReturnType<typeof getOutlet>>,
): AdminOutletAvailabilityDto {
  const schedule = OutletOperatingHoursSchema.safeParse(outlet.operatingHours);
  const overrideActive =
    outlet.orderingOverride !== null &&
    (!outlet.orderingOverrideUntil ||
      outlet.orderingOverrideUntil > new Date());
  return {
    operatingHours: schedule.success ? schedule.data : null,
    timezone: outlet.timezone ?? "UTC",
    orderingOverride: overrideActive ? outlet.orderingOverride : null,
    orderingOverrideUntil: overrideActive
      ? (outlet.orderingOverrideUntil?.toISOString() ?? null)
      : null,
    orderingOverrideReason: overrideActive
      ? outlet.orderingOverrideReason
      : null,
    effective: evaluateOutletAvailability(outlet),
  };
}

async function getOutlet(authorization: AuthorizationContext, market: Market) {
  const outlet = await prisma.outlet.findFirst({
    where: { id: resolveAdminOutletId(authorization), market },
    select,
  });
  if (!outlet) throw new NotFoundError("Outlet not found for this admin user.");
  return outlet;
}

export async function getAdminOutletAvailability(
  authorization: AuthorizationContext,
  market: Market,
) {
  return toDto(await getOutlet(authorization, market));
}

export async function updateAdminOutletAvailability(
  authorization: AuthorizationContext,
  market: Market,
  input: AdminUpdateOutletAvailabilityInput,
) {
  const outlet = await getOutlet(authorization, market);
  const now = new Date();
  const currentOverrideActive =
    outlet.orderingOverride !== null &&
    (!outlet.orderingOverrideUntil || outlet.orderingOverrideUntil > now);
  const currentOverride = currentOverrideActive
    ? outlet.orderingOverride
    : null;
  const orderingOverride =
    input.orderingOverride !== undefined
      ? input.orderingOverride
      : currentOverride;
  const orderingOverrideUntil = orderingOverride
    ? input.orderingOverride !== undefined
      ? input.orderingOverrideUntil
        ? new Date(input.orderingOverrideUntil)
        : null
      : input.orderingOverrideUntil !== undefined
        ? input.orderingOverrideUntil
          ? new Date(input.orderingOverrideUntil)
          : null
        : currentOverrideActive
          ? outlet.orderingOverrideUntil
          : null
    : null;
  const orderingOverrideReason = orderingOverride
    ? input.orderingOverride !== undefined
      ? (input.orderingOverrideReason ?? null)
      : input.orderingOverrideReason !== undefined
        ? input.orderingOverrideReason
        : currentOverrideActive
          ? outlet.orderingOverrideReason
          : null
    : null;
  const hasOverrideUpdate =
    input.orderingOverride !== undefined ||
    input.orderingOverrideUntil !== undefined ||
    input.orderingOverrideReason !== undefined;

  if (
    orderingOverride === null &&
    (input.orderingOverrideUntil != null ||
      input.orderingOverrideReason != null)
  ) {
    throw new ValidationError(
      "An ordering override is required before setting its expiry or reason.",
    );
  }
  if (orderingOverrideUntil && orderingOverrideUntil <= now) {
    throw new ValidationError(
      "Ordering override expiry must be in the future.",
    );
  }

  const updated = await prisma.outlet.update({
    where: { id: outlet.id },
    data: {
      ...(input.operatingHours !== undefined
        ? {
            operatingHours:
              input.operatingHours === null
                ? Prisma.DbNull
                : input.operatingHours,
          }
        : {}),
      ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
      ...(hasOverrideUpdate
        ? {
            orderingOverride,
            orderingOverrideUntil,
            orderingOverrideReason,
          }
        : {}),
    },
    select,
  });
  return toDto(updated);
}
