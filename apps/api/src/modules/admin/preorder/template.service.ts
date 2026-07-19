import { Prisma, prisma } from "@repo/db";
import type {
  AdminCreatePreOrderTemplateInput,
  AdminCreatePreOrderTemplateItemInput,
  AdminListPreOrderTemplatesQuery,
  AdminPreOrderTemplateDto,
  AdminPreOrderTemplateItemDto,
  AdminPublishPreOrderTemplateInput,
  AdminPublishPreOrderTemplateResultDto,
  AdminPublishPreOrderTemplateResultEntryDto,
  AdminUpdatePreOrderTemplateInput,
  AdminUpdatePreOrderTemplateItemInput,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import {
  formatZonedDateOnly,
  resolveZonedDateTime,
  subtractHours,
} from "@/lib/timezone.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import {
  catalogAvailabilityUpdate,
  requireKitchenForOutlet,
  requireMenuItemForOutlet,
  resolveAdminOutletId,
} from "@/modules/admin/catalog/helpers.js";

type PreOrderTemplateItemRow = Prisma.PreOrderTemplateItemGetPayload<{
  include: { menuItem: { select: { name: true } } };
}>;

type PreOrderTemplateRow = Prisma.PreOrderTemplateGetPayload<{
  include: {
    kitchen: { select: { name: true } };
    items: {
      include: { menuItem: { select: { name: true } } };
      orderBy: { createdAt: "asc" };
    };
    publishedSlots: {
      select: { createdAt: true };
      orderBy: { createdAt: "desc" };
      take: 1;
    };
  };
}>;

const templateInclude = {
  kitchen: { select: { name: true } },
  items: {
    include: { menuItem: { select: { name: true } } },
    orderBy: { createdAt: "asc" },
  },
  publishedSlots: {
    select: { createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 1,
  },
} satisfies Prisma.PreOrderTemplateInclude;

function toTemplateItemDto(
  item: PreOrderTemplateItemRow,
): AdminPreOrderTemplateItemDto {
  return {
    id: item.id,
    templateId: item.templateId,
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

function toTemplateDto(
  template: PreOrderTemplateRow,
): AdminPreOrderTemplateDto {
  return {
    id: template.id,
    outletId: template.outletId,
    kitchenId: template.kitchenId,
    kitchenName: template.kitchen?.name ?? null,
    code: template.code,
    name: template.name,
    mode: template.mode,
    depositType: template.depositType,
    depositValueMinor: template.depositValueMinor,
    depositBasisPoints: template.depositBasisPoints,
    advanceCapacity: template.advanceCapacity,
    payLaterCapacity: template.payLaterCapacity,
    bookingCutoffHoursBefore: template.bookingCutoffHoursBefore,
    amendmentCutoffHoursBefore: template.amendmentCutoffHoursBefore,
    cancellationWindowHours: template.cancellationWindowHours,
    isActive: template.isActive,
    itemCount: template.items.filter((item) => item.isActive).length,
    lastPublishedAt:
      template.publishedSlots[0]?.createdAt.toISOString() ?? null,
    items: template.items.map(toTemplateItemDto),
    createdAt: template.createdAt.toISOString(),
    updatedAt: template.updatedAt.toISOString(),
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

async function requireTemplateForOutlet(templateId: string, outletId: string) {
  const template = await prisma.preOrderTemplate.findFirst({
    where: { id: templateId, outletId },
  });

  if (!template) {
    throw new NotFoundError("Pre-order template not found for this outlet.");
  }

  return template;
}

async function getTemplateDto(
  templateId: string,
): Promise<AdminPreOrderTemplateDto> {
  const template = await prisma.preOrderTemplate.findUniqueOrThrow({
    where: { id: templateId },
    include: templateInclude,
  });

  return toTemplateDto(template);
}

export async function listAdminPreOrderTemplates(
  authorization: AuthorizationContext,
  query: AdminListPreOrderTemplatesQuery,
): Promise<AdminPreOrderTemplateDto[]> {
  const outletId = resolveAdminOutletId(authorization);

  if (query.kitchenId) {
    await requireKitchenForOutlet(query.kitchenId, outletId);
  }

  const templates = await prisma.preOrderTemplate.findMany({
    where: {
      outletId,
      ...(query.kitchenId ? { kitchenId: query.kitchenId } : {}),
      ...(query.includeInactive ? {} : { isActive: true }),
    },
    include: templateInclude,
    orderBy: [{ name: "asc" }],
  });

  return templates.map(toTemplateDto);
}

export async function createAdminPreOrderTemplate(
  authorization: AuthorizationContext,
  input: AdminCreatePreOrderTemplateInput,
): Promise<AdminPreOrderTemplateDto> {
  const outletId = resolveAdminOutletId(authorization);

  if (input.kitchenId) {
    await requireKitchenForOutlet(input.kitchenId, outletId);
  }

  validateDeposit(input);

  const existing = await prisma.preOrderTemplate.findFirst({
    where: { outletId, code: input.code },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError(
      "A pre-order template with this code already exists.",
    );
  }

  const template = await prisma.preOrderTemplate.create({
    data: {
      outletId,
      kitchenId: input.kitchenId ?? null,
      code: input.code,
      name: input.name,
      mode: input.mode,
      depositType: input.depositType ?? null,
      depositValueMinor: input.depositValueMinor ?? null,
      depositBasisPoints: input.depositBasisPoints ?? null,
      advanceCapacity: input.advanceCapacity ?? null,
      payLaterCapacity: input.payLaterCapacity ?? null,
      bookingCutoffHoursBefore: input.bookingCutoffHoursBefore ?? null,
      amendmentCutoffHoursBefore: input.amendmentCutoffHoursBefore ?? null,
      cancellationWindowHours: input.cancellationWindowHours ?? null,
      isActive: input.isActive ?? true,
    },
    select: { id: true },
  });

  return getTemplateDto(template.id);
}

export async function updateAdminPreOrderTemplate(
  authorization: AuthorizationContext,
  templateId: string,
  input: AdminUpdatePreOrderTemplateInput,
): Promise<AdminPreOrderTemplateDto> {
  const outletId = resolveAdminOutletId(authorization);
  const template = await requireTemplateForOutlet(templateId, outletId);

  if (input.kitchenId) {
    await requireKitchenForOutlet(input.kitchenId, outletId);
  }

  if (input.code) {
    const existing = await prisma.preOrderTemplate.findFirst({
      where: { outletId, code: input.code, NOT: { id: templateId } },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictError(
        "A pre-order template with this code already exists.",
      );
    }
  }

  validateDeposit({
    depositType:
      input.depositType === undefined
        ? template.depositType
        : input.depositType,
    depositValueMinor:
      input.depositValueMinor === undefined
        ? template.depositValueMinor
        : input.depositValueMinor,
    depositBasisPoints:
      input.depositBasisPoints === undefined
        ? template.depositBasisPoints
        : input.depositBasisPoints,
  });

  await prisma.preOrderTemplate.update({
    where: { id: templateId },
    data: {
      kitchenId: input.kitchenId === undefined ? undefined : input.kitchenId,
      code: input.code ?? undefined,
      name: input.name ?? undefined,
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
      advanceCapacity:
        input.advanceCapacity === undefined ? undefined : input.advanceCapacity,
      payLaterCapacity:
        input.payLaterCapacity === undefined
          ? undefined
          : input.payLaterCapacity,
      bookingCutoffHoursBefore:
        input.bookingCutoffHoursBefore === undefined
          ? undefined
          : input.bookingCutoffHoursBefore,
      amendmentCutoffHoursBefore:
        input.amendmentCutoffHoursBefore === undefined
          ? undefined
          : input.amendmentCutoffHoursBefore,
      cancellationWindowHours:
        input.cancellationWindowHours === undefined
          ? undefined
          : input.cancellationWindowHours,
      isActive: input.isActive ?? undefined,
    },
  });

  return getTemplateDto(templateId);
}

export async function deactivateAdminPreOrderTemplate(
  authorization: AuthorizationContext,
  templateId: string,
): Promise<AdminPreOrderTemplateDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireTemplateForOutlet(templateId, outletId);

  // Deactivating a template only disables future publishing. Already-published
  // slots are independent and intentionally untouched.
  await prisma.preOrderTemplate.update({
    where: { id: templateId },
    data: { isActive: false },
  });

  return getTemplateDto(templateId);
}

export async function createAdminPreOrderTemplateItem(
  authorization: AuthorizationContext,
  templateId: string,
  input: AdminCreatePreOrderTemplateItemInput,
): Promise<AdminPreOrderTemplateDto> {
  const outletId = resolveAdminOutletId(authorization);
  const template = await requireTemplateForOutlet(templateId, outletId);
  const menuItem = await requireMenuItemForOutlet(input.menuItemId, outletId);

  if (template.kitchenId && menuItem.kitchenId !== template.kitchenId) {
    throw new ValidationError("Menu item must belong to the template kitchen.");
  }

  validateDeposit(input);

  const existing = await prisma.preOrderTemplateItem.findUnique({
    where: {
      templateId_menuItemId: { templateId, menuItemId: input.menuItemId },
    },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError(
      "This menu item is already configured for the template.",
    );
  }

  // When the admin onboards the item to pre-order from the picker, also patch
  // the underlying MenuItem's catalog flags. "inherit" mode resolves to the
  // template default so the catalog advertises the mode this config offers.
  const menuItemFlagUpdate = catalogAvailabilityUpdate(
    input.catalogAvailability,
    input.mode ?? template.mode,
  );

  await prisma.$transaction([
    prisma.preOrderTemplateItem.create({
      data: {
        templateId,
        menuItemId: input.menuItemId,
        mode: input.mode ?? null,
        depositType: input.depositType ?? null,
        depositValueMinor: input.depositValueMinor ?? null,
        depositBasisPoints: input.depositBasisPoints ?? null,
        isActive: input.isActive ?? true,
      },
    }),
    ...(menuItemFlagUpdate
      ? [
          prisma.menuItem.update({
            where: { id: input.menuItemId },
            data: menuItemFlagUpdate,
          }),
        ]
      : []),
  ]);

  return getTemplateDto(templateId);
}

export async function updateAdminPreOrderTemplateItem(
  authorization: AuthorizationContext,
  templateId: string,
  itemId: string,
  input: AdminUpdatePreOrderTemplateItemInput,
): Promise<AdminPreOrderTemplateDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireTemplateForOutlet(templateId, outletId);

  const item = await prisma.preOrderTemplateItem.findFirst({
    where: { id: itemId, templateId },
  });

  if (!item) {
    throw new NotFoundError("Pre-order template item not found.");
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

  await prisma.preOrderTemplateItem.update({
    where: { id: itemId },
    data: {
      mode: input.mode === undefined ? undefined : input.mode,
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

  return getTemplateDto(templateId);
}

export async function deactivateAdminPreOrderTemplateItem(
  authorization: AuthorizationContext,
  templateId: string,
  itemId: string,
): Promise<AdminPreOrderTemplateDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireTemplateForOutlet(templateId, outletId);

  const item = await prisma.preOrderTemplateItem.findFirst({
    where: { id: itemId, templateId },
  });

  if (!item) {
    throw new NotFoundError("Pre-order template item not found.");
  }

  await prisma.preOrderTemplateItem.update({
    where: { id: itemId },
    data: { isActive: false },
  });

  return getTemplateDto(templateId);
}

type PublishableTemplate = Prisma.PreOrderTemplateGetPayload<{
  include: { items: true };
}>;

/**
 * Resolve the per-slot value for an overridable field: a per-date override wins
 * when supplied (including an explicit null), otherwise the template default.
 */
function resolveOverride<T>(
  override: T | undefined,
  templateDefault: T,
): T {
  return override === undefined ? templateDefault : override;
}

/**
 * Build the slot-item rows for a published slot. Each template item resolves its
 * mode/deposit against the template's global default (null on the item = inherit).
 */
function buildSlotItems(template: PublishableTemplate) {
  return template.items
    .filter((item) => item.isActive)
    .map((item) => {
      const usesItemDeposit = item.depositType !== null;
      return {
        menuItemId: item.menuItemId,
        mode: item.mode ?? template.mode,
        depositType: usesItemDeposit ? item.depositType : template.depositType,
        depositValueMinor: usesItemDeposit
          ? item.depositValueMinor
          : template.depositValueMinor,
        depositBasisPoints: usesItemDeposit
          ? item.depositBasisPoints
          : template.depositBasisPoints,
        isActive: true,
      };
    });
}

export async function publishAdminPreOrderTemplate(
  authorization: AuthorizationContext,
  templateId: string,
  input: AdminPublishPreOrderTemplateInput,
): Promise<AdminPublishPreOrderTemplateResultDto> {
  const outletId = resolveAdminOutletId(authorization);

  // Single fetch doubles as the outlet-ownership check (findFirst with the
  // outletId filter) and loads the items needed to build slot rows.
  const template = await prisma.preOrderTemplate.findFirst({
    where: { id: templateId, outletId },
    include: { items: true },
  });

  if (!template) {
    throw new NotFoundError("Pre-order template not found for this outlet.");
  }

  if (!template.isActive) {
    throw new ValidationError("Cannot publish an inactive template.");
  }

  const slotItems = buildSlotItems(template);
  if (slotItems.length === 0) {
    throw new ValidationError("Template has no active items to publish.");
  }

  const outlet = await prisma.outlet.findUniqueOrThrow({
    where: { id: outletId },
    select: { timezone: true },
  });
  const today = formatZonedDateOnly(new Date(), outlet.timezone);
  const pastDate = input.dates.find((entry) => entry.fulfillmentDate < today);

  if (pastDate) {
    throw new ValidationError(
      "Pre-order slots can only be published for today or a future date.",
    );
  }

  // Resolve every code up front, then look up all collisions in one query
  // instead of a findFirst per date.
  const codeFor = (entry: (typeof input.dates)[number]) =>
    `${template.code}-${entry.fulfillmentDate}-${entry.slotTime.replace(":", "")}`;

  const existingSlots = await prisma.preOrderSlot.findMany({
    where: { outletId, code: { in: input.dates.map(codeFor) } },
    select: { id: true, code: true },
  });
  const existingByCode = new Map(existingSlots.map((s) => [s.code, s.id]));

  const results: AdminPublishPreOrderTemplateResultEntryDto[] = [];

  for (const entry of input.dates) {
    const code = codeFor(entry);
    const base: AdminPublishPreOrderTemplateResultEntryDto = {
      fulfillmentDate: entry.fulfillmentDate,
      slotTime: entry.slotTime,
      status: "failed",
      slotId: null,
      code,
      reason: null,
    };

    try {
      const existingId = existingByCode.get(code);

      if (existingId) {
        results.push({
          ...base,
          status: "skipped",
          slotId: existingId,
          reason: "A slot with this code already exists for this date.",
        });
        continue;
      }

      const fulfillmentInstant = resolveZonedDateTime(
        entry.fulfillmentDate,
        entry.slotTime,
        outlet.timezone,
      );

      const bookingCutoffHours = resolveOverride(
        entry.overrides?.bookingCutoffHoursBefore,
        template.bookingCutoffHoursBefore,
      );
      const amendmentCutoffHours = resolveOverride(
        entry.overrides?.amendmentCutoffHoursBefore,
        template.amendmentCutoffHoursBefore,
      );

      const slot = await prisma.preOrderSlot.create({
        data: {
          outletId,
          kitchenId: template.kitchenId,
          templateId: template.id,
          code,
          name: template.name,
          fulfillmentDate: new Date(`${entry.fulfillmentDate}T00:00:00.000Z`),
          slotTime: entry.slotTime,
          orderCutoffAt:
            bookingCutoffHours == null
              ? null
              : subtractHours(fulfillmentInstant, bookingCutoffHours),
          amendmentCutoffAt:
            amendmentCutoffHours == null
              ? null
              : subtractHours(fulfillmentInstant, amendmentCutoffHours),
          cancellationWindowHours: resolveOverride(
            entry.overrides?.cancellationWindowHours,
            template.cancellationWindowHours,
          ),
          advanceCapacity: resolveOverride(
            entry.overrides?.advanceCapacity,
            template.advanceCapacity,
          ),
          payLaterCapacity: resolveOverride(
            entry.overrides?.payLaterCapacity,
            template.payLaterCapacity,
          ),
          isActive: true,
          items: { create: slotItems },
        },
        select: { id: true },
      });

      results.push({ ...base, status: "created", slotId: slot.id });
    } catch (error) {
      // A concurrent publish can lose the race on the unique (outletId, code)
      // constraint — treat that as skipped, not failed.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        results.push({
          ...base,
          status: "skipped",
          reason: "A slot with this code already exists for this date.",
        });
        continue;
      }

      results.push({
        ...base,
        reason: error instanceof Error ? error.message : "Unknown error.",
      });
    }
  }

  return {
    templateId: template.id,
    createdCount: results.filter((r) => r.status === "created").length,
    skippedCount: results.filter((r) => r.status === "skipped").length,
    failedCount: results.filter((r) => r.status === "failed").length,
    results,
  };
}
