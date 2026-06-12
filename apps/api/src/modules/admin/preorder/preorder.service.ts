import { Prisma, prisma } from "@repo/db";
import type {
  AdminCreatePreOrderSlotInput,
  AdminCreatePreOrderSlotItemInput,
  AdminListPreOrderSlotsQuery,
  AdminPreOrderSlotDto,
  AdminPreOrderSlotItemDto,
  AdminUpdatePreOrderSlotInput,
  AdminUpdatePreOrderSlotItemInput,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import {
  requireKitchenForOutlet,
  requireMenuItemForOutlet,
  resolveAdminOutletId,
} from "@/modules/admin/catalog/helpers.js";

type PreOrderSlotItemRow = Prisma.PreOrderSlotItemGetPayload<{
  include: { menuItem: { select: { name: true } } };
}>;

type PreOrderSlotRow = Prisma.PreOrderSlotGetPayload<{
  include: {
    kitchen: { select: { name: true } };
    items: {
      include: { menuItem: { select: { name: true } } };
      orderBy: { createdAt: "asc" };
    };
  };
}>;

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function parseDateTime(
  value: string | null | undefined,
): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return new Date(value);
}

function toSlotItemDto(item: PreOrderSlotItemRow): AdminPreOrderSlotItemDto {
  return {
    id: item.id,
    slotId: item.slotId,
    menuItemId: item.menuItemId,
    menuItemName: item.menuItem.name,
    mode: item.mode,
    depositType: item.depositType,
    depositValueMinor: item.depositValueMinor,
    depositBasisPoints: item.depositBasisPoints,
    isActive: item.isActive,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

function toSlotDto(slot: PreOrderSlotRow): AdminPreOrderSlotDto {
  return {
    id: slot.id,
    outletId: slot.outletId,
    kitchenId: slot.kitchenId,
    kitchenName: slot.kitchen?.name ?? null,
    code: slot.code,
    name: slot.name,
    fulfillmentDate: formatDateOnly(slot.fulfillmentDate),
    orderCutoffAt: slot.orderCutoffAt?.toISOString() ?? null,
    amendmentCutoffAt: slot.amendmentCutoffAt?.toISOString() ?? null,
    cancellationWindowHours: slot.cancellationWindowHours,
    advanceCapacity: slot.advanceCapacity,
    payLaterCapacity: slot.payLaterCapacity,
    isActive: slot.isActive,
    itemCount: slot.items.filter((item) => item.isActive).length,
    items: slot.items.map(toSlotItemDto),
    createdAt: slot.createdAt.toISOString(),
    updatedAt: slot.updatedAt.toISOString(),
  };
}

function validateDeposit(input: {
  depositType?: "fixed_amount" | "percentage" | null;
  depositValueMinor?: number | null;
  depositBasisPoints?: number | null;
}) {
  if (input.depositType === "fixed_amount" && input.depositValueMinor == null) {
    throw new ValidationError(
      "depositValueMinor is required for fixed deposits.",
    );
  }

  if (input.depositType === "percentage" && input.depositBasisPoints == null) {
    throw new ValidationError(
      "depositBasisPoints is required for percentage deposits.",
    );
  }
}

async function requireSlotForOutlet(slotId: string, outletId: string) {
  const slot = await prisma.preOrderSlot.findFirst({
    where: { id: slotId, outletId },
  });

  if (!slot) {
    throw new NotFoundError("Pre-order slot not found for this outlet.");
  }

  return slot;
}

async function getSlotDto(slotId: string): Promise<AdminPreOrderSlotDto> {
  const slot = await prisma.preOrderSlot.findUniqueOrThrow({
    where: { id: slotId },
    include: {
      kitchen: { select: { name: true } },
      items: {
        include: { menuItem: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return toSlotDto(slot);
}

export async function listAdminPreOrderSlots(
  authorization: AuthorizationContext,
  query: AdminListPreOrderSlotsQuery,
): Promise<AdminPreOrderSlotDto[]> {
  const outletId = resolveAdminOutletId(authorization);

  if (query.kitchenId) {
    await requireKitchenForOutlet(query.kitchenId, outletId);
  }

  const slots = await prisma.preOrderSlot.findMany({
    where: {
      outletId,
      ...(query.kitchenId ? { kitchenId: query.kitchenId } : {}),
      ...(query.date ? { fulfillmentDate: parseDateOnly(query.date) } : {}),
      ...(query.includeInactive ? {} : { isActive: true }),
    },
    include: {
      kitchen: { select: { name: true } },
      items: {
        include: { menuItem: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: [{ fulfillmentDate: "asc" }, { name: "asc" }],
  });

  return slots.map(toSlotDto);
}

export async function createAdminPreOrderSlot(
  authorization: AuthorizationContext,
  input: AdminCreatePreOrderSlotInput,
): Promise<AdminPreOrderSlotDto> {
  const outletId = resolveAdminOutletId(authorization);

  if (input.kitchenId) {
    await requireKitchenForOutlet(input.kitchenId, outletId);
  }

  const existing = await prisma.preOrderSlot.findFirst({
    where: { outletId, code: input.code },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("A pre-order slot with this code already exists.");
  }

  const slot = await prisma.preOrderSlot.create({
    data: {
      outletId,
      kitchenId: input.kitchenId ?? null,
      code: input.code,
      name: input.name,
      fulfillmentDate: parseDateOnly(input.fulfillmentDate),
      orderCutoffAt: parseDateTime(input.orderCutoffAt) ?? null,
      amendmentCutoffAt: parseDateTime(input.amendmentCutoffAt) ?? null,
      cancellationWindowHours: input.cancellationWindowHours ?? null,
      advanceCapacity: input.advanceCapacity ?? null,
      payLaterCapacity: input.payLaterCapacity ?? null,
      isActive: input.isActive ?? true,
    },
    select: { id: true },
  });

  return getSlotDto(slot.id);
}

export async function updateAdminPreOrderSlot(
  authorization: AuthorizationContext,
  slotId: string,
  input: AdminUpdatePreOrderSlotInput,
): Promise<AdminPreOrderSlotDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireSlotForOutlet(slotId, outletId);

  if (input.kitchenId) {
    await requireKitchenForOutlet(input.kitchenId, outletId);
  }

  if (input.code) {
    const existing = await prisma.preOrderSlot.findFirst({
      where: { outletId, code: input.code, NOT: { id: slotId } },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictError(
        "A pre-order slot with this code already exists.",
      );
    }
  }

  await prisma.preOrderSlot.update({
    where: { id: slotId },
    data: {
      kitchenId: input.kitchenId === undefined ? undefined : input.kitchenId,
      code: input.code ?? undefined,
      name: input.name ?? undefined,
      fulfillmentDate: input.fulfillmentDate
        ? parseDateOnly(input.fulfillmentDate)
        : undefined,
      orderCutoffAt: parseDateTime(input.orderCutoffAt),
      amendmentCutoffAt: parseDateTime(input.amendmentCutoffAt),
      cancellationWindowHours:
        input.cancellationWindowHours === undefined
          ? undefined
          : input.cancellationWindowHours,
      advanceCapacity:
        input.advanceCapacity === undefined ? undefined : input.advanceCapacity,
      payLaterCapacity:
        input.payLaterCapacity === undefined
          ? undefined
          : input.payLaterCapacity,
      isActive: input.isActive ?? undefined,
    },
  });

  return getSlotDto(slotId);
}

export async function deactivateAdminPreOrderSlot(
  authorization: AuthorizationContext,
  slotId: string,
): Promise<AdminPreOrderSlotDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireSlotForOutlet(slotId, outletId);

  await prisma.$transaction([
    prisma.preOrderSlot.update({
      where: { id: slotId },
      data: { isActive: false },
    }),
    prisma.preOrderSlotItem.updateMany({
      where: { slotId },
      data: { isActive: false },
    }),
  ]);

  return getSlotDto(slotId);
}

export async function createAdminPreOrderSlotItem(
  authorization: AuthorizationContext,
  slotId: string,
  input: AdminCreatePreOrderSlotItemInput,
): Promise<AdminPreOrderSlotDto> {
  const outletId = resolveAdminOutletId(authorization);
  const slot = await requireSlotForOutlet(slotId, outletId);
  const menuItem = await requireMenuItemForOutlet(input.menuItemId, outletId);

  if (slot.kitchenId && menuItem.kitchenId !== slot.kitchenId) {
    throw new ValidationError("Menu item must belong to the slot kitchen.");
  }

  validateDeposit(input);

  const existing = await prisma.preOrderSlotItem.findUnique({
    where: { slotId_menuItemId: { slotId, menuItemId: input.menuItemId } },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError(
      "This menu item is already configured for the slot.",
    );
  }

  await prisma.preOrderSlotItem.create({
    data: {
      slotId,
      menuItemId: input.menuItemId,
      mode: input.mode,
      depositType: input.depositType ?? null,
      depositValueMinor: input.depositValueMinor ?? null,
      depositBasisPoints: input.depositBasisPoints ?? null,
      isActive: input.isActive ?? true,
    },
  });

  return getSlotDto(slotId);
}

export async function updateAdminPreOrderSlotItem(
  authorization: AuthorizationContext,
  slotId: string,
  itemId: string,
  input: AdminUpdatePreOrderSlotItemInput,
): Promise<AdminPreOrderSlotDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireSlotForOutlet(slotId, outletId);

  const item = await prisma.preOrderSlotItem.findFirst({
    where: { id: itemId, slotId },
  });

  if (!item) {
    throw new NotFoundError("Pre-order slot item not found.");
  }

  validateDeposit({
    depositType:
      input.depositType === undefined ? item.depositType : input.depositType,
    depositValueMinor:
      input.depositValueMinor === undefined
        ? item.depositValueMinor
        : input.depositValueMinor,
    depositBasisPoints:
      input.depositBasisPoints === undefined
        ? item.depositBasisPoints
        : input.depositBasisPoints,
  });

  await prisma.preOrderSlotItem.update({
    where: { id: itemId },
    data: {
      mode: input.mode ?? undefined,
      depositType:
        input.depositType === undefined ? undefined : input.depositType,
      depositValueMinor:
        input.depositValueMinor === undefined
          ? undefined
          : input.depositValueMinor,
      depositBasisPoints:
        input.depositBasisPoints === undefined
          ? undefined
          : input.depositBasisPoints,
      isActive: input.isActive ?? undefined,
    },
  });

  return getSlotDto(slotId);
}

export async function deactivateAdminPreOrderSlotItem(
  authorization: AuthorizationContext,
  slotId: string,
  itemId: string,
): Promise<AdminPreOrderSlotDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireSlotForOutlet(slotId, outletId);

  const item = await prisma.preOrderSlotItem.findFirst({
    where: { id: itemId, slotId },
  });

  if (!item) {
    throw new NotFoundError("Pre-order slot item not found.");
  }

  await prisma.preOrderSlotItem.update({
    where: { id: itemId },
    data: { isActive: false },
  });

  return getSlotDto(slotId);
}
