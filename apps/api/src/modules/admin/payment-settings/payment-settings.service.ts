import { Prisma, prisma, type Market } from "@repo/db";
import {
  normalizeOutletPaymentSettings,
  type AdminUpdateOutletPaymentSettingsInput,
  type OutletPaymentSettings,
} from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import { resolveAdminOutletId } from "@/modules/admin/catalog/helpers.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

async function getAdminOutlet(
  authorization: AuthorizationContext,
  market: Market,
) {
  const outletId = resolveAdminOutletId(authorization);
  const outlet = await prisma.outlet.findFirst({
    where: { id: outletId, market },
    select: { id: true, paymentSettings: true },
  });

  if (!outlet) {
    throw new NotFoundError("Outlet not found for this admin user.");
  }

  return outlet;
}

export async function getAdminPaymentSettings(
  authorization: AuthorizationContext,
  market: Market,
): Promise<OutletPaymentSettings> {
  const outlet = await getAdminOutlet(authorization, market);
  return normalizeOutletPaymentSettings(outlet.paymentSettings);
}

export async function updateAdminPaymentSettings(
  authorization: AuthorizationContext,
  market: Market,
  input: AdminUpdateOutletPaymentSettingsInput,
): Promise<OutletPaymentSettings> {
  const outlet = await getAdminOutlet(authorization, market);
  const paymentSettings = normalizeOutletPaymentSettings(input);

  const updated = await prisma.outlet.update({
    where: { id: outlet.id },
    data: {
      paymentSettings: paymentSettings as unknown as Prisma.InputJsonValue,
    },
    select: { paymentSettings: true },
  });

  return normalizeOutletPaymentSettings(updated.paymentSettings);
}
