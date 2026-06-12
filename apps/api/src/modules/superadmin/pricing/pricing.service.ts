import { prisma, Prisma, type Market } from "@repo/db";
import type {
  AdminCreatePricingRuleInput,
  AdminPricingRuleDto,
  AdminUpdatePricingRuleInput,
  PricingRuleMetadata,
} from "@repo/shared";
import { validateMergedPricingRule } from "@repo/shared";
import { z } from "zod";

import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";

type PricingRuleRow = Awaited<ReturnType<typeof prisma.pricingRule.findFirst>>;

function toMetadataDto(value: unknown): PricingRuleMetadata {
  if (value == null) return null;
  return value as PricingRuleMetadata;
}

function toMetadataInput(
  value: PricingRuleMetadata | undefined,
): Prisma.InputJsonValue | Prisma.NullTypes.DbNull | undefined {
  if (value === undefined) return undefined;
  if (value === null) return Prisma.DbNull;
  return value as Prisma.InputJsonValue;
}

function toDto(row: NonNullable<PricingRuleRow>): AdminPricingRuleDto {
  return {
    id: row.id,
    market: row.market,
    code: row.code,
    name: row.name,
    kind: row.kind,
    calculationType: row.calculationType,
    rateBps: row.rateBps,
    amountMinor: row.amountMinor,
    currencyCode: row.currencyCode,
    appliesTo: row.appliesTo,
    isTaxable: row.isTaxable,
    isCustomerOptional: row.isCustomerOptional,
    isActive: row.isActive,
    effectiveFrom: row.effectiveFrom.toISOString(),
    effectiveTo: row.effectiveTo ? row.effectiveTo.toISOString() : null,
    metadata: toMetadataDto(row.metadata),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listPricingRules(
  market: Market,
): Promise<AdminPricingRuleDto[]> {
  const rows = await prisma.pricingRule.findMany({
    where: { market },
    orderBy: [{ isActive: "desc" }, { effectiveFrom: "desc" }, { code: "asc" }],
  });

  return rows.map(toDto);
}

export async function createPricingRule(
  market: Market,
  input: AdminCreatePricingRuleInput,
): Promise<AdminPricingRuleDto> {
  await ensureUniqueCode(market, input.code);

  const row = await prisma.pricingRule.create({
    data: {
      market,
      code: input.code,
      name: input.name,
      kind: input.kind,
      calculationType: input.calculationType,
      rateBps:
        input.calculationType === "percentage" ? (input.rateBps ?? null) : null,
      amountMinor:
        input.calculationType === "fixed" ? (input.amountMinor ?? null) : null,
      currencyCode: input.currencyCode,
      appliesTo: input.appliesTo,
      isTaxable: input.isTaxable ?? false,
      isCustomerOptional: input.isCustomerOptional ?? false,
      isActive: input.isActive ?? true,
      effectiveFrom: input.effectiveFrom
        ? new Date(input.effectiveFrom)
        : new Date(),
      effectiveTo: input.effectiveTo ? new Date(input.effectiveTo) : null,
      metadata: toMetadataInput(input.metadata) ?? Prisma.DbNull,
    },
  });

  return toDto(row);
}

export async function updatePricingRule(
  id: string,
  input: AdminUpdatePricingRuleInput,
): Promise<AdminPricingRuleDto> {
  const existing = await prisma.pricingRule.findUnique({ where: { id } });

  if (!existing) {
    throw new NotFoundError("Pricing rule not found.");
  }

  const merged = mergePatch(existing, input);

  const result = z
    .object({})
    .passthrough()
    .superRefine((value, ctx) => {
      validateMergedPricingRule(value as never, ctx);
    })
    .safeParse(merged);

  if (!result.success) {
    throw new ValidationError(
      "Pricing rule update is invalid.",
      result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  if (input.code && input.code !== existing.code) {
    await ensureUniqueCode(existing.market, input.code, id);
  }

  const calculationType = input.calculationType ?? existing.calculationType;
  const row = await prisma.pricingRule.update({
    where: { id },
    data: {
      code: input.code ?? undefined,
      name: input.name ?? undefined,
      kind: input.kind ?? undefined,
      calculationType: input.calculationType ?? undefined,
      currencyCode: input.currencyCode ?? undefined,
      appliesTo: input.appliesTo ?? undefined,
      isTaxable: input.isTaxable ?? undefined,
      isCustomerOptional: input.isCustomerOptional ?? undefined,
      isActive: input.isActive ?? undefined,
      rateBps:
        calculationType === "percentage"
          ? (input.rateBps ?? existing.rateBps)
          : null,
      amountMinor:
        calculationType === "fixed"
          ? (input.amountMinor ?? existing.amountMinor)
          : null,
      effectiveFrom: input.effectiveFrom
        ? new Date(input.effectiveFrom)
        : undefined,
      effectiveTo:
        input.effectiveTo === undefined
          ? undefined
          : input.effectiveTo
            ? new Date(input.effectiveTo)
            : null,
      metadata:
        input.metadata === undefined
          ? undefined
          : toMetadataInput(input.metadata),
    },
  });

  return toDto(row);
}

export async function deactivatePricingRule(
  id: string,
): Promise<AdminPricingRuleDto> {
  return updatePricingRule(id, { isActive: false });
}

function mergePatch(
  existing: NonNullable<PricingRuleRow>,
  input: AdminUpdatePricingRuleInput,
) {
  return {
    code: input.code ?? existing.code,
    name: input.name ?? existing.name,
    kind: input.kind ?? existing.kind,
    calculationType: input.calculationType ?? existing.calculationType,
    rateBps: input.rateBps === undefined ? existing.rateBps : input.rateBps,
    amountMinor:
      input.amountMinor === undefined
        ? existing.amountMinor
        : input.amountMinor,
    currencyCode: input.currencyCode ?? existing.currencyCode,
    appliesTo: input.appliesTo ?? existing.appliesTo,
    isTaxable: input.isTaxable ?? existing.isTaxable,
    isCustomerOptional: input.isCustomerOptional ?? existing.isCustomerOptional,
    isActive: input.isActive ?? existing.isActive,
    metadata:
      input.metadata === undefined
        ? toMetadataDto(existing.metadata)
        : input.metadata,
  };
}

async function ensureUniqueCode(
  market: Market,
  code: string,
  ignoreId?: string,
) {
  const clash = await prisma.pricingRule.findFirst({
    where: { market, code, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) },
    select: { id: true },
  });

  if (clash) {
    throw new ValidationError("A pricing rule with this code already exists.", [
      { path: "code", message: "Code must be unique within the market." },
    ]);
  }
}
