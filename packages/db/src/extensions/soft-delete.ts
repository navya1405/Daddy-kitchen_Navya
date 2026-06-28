import { AsyncLocalStorage } from "node:async_hooks";

import {
  Prisma,
  type Market,
  type PrismaClient as BasePrismaClient,
} from "@prisma/client";

type QueryArgs = {
  where?: Record<string, unknown>;
  data?: unknown;
  include?: unknown;
  select?: unknown;
  includeDeleted?: boolean;
};

type QueryParams = {
  model?: string;
  operation: string;
  args: QueryArgs;
  query: (args: QueryArgs) => Promise<unknown>;
};

type ModelDelegate = {
  findMany: (args: QueryArgs) => Promise<unknown[]>;
  findFirst: (args: QueryArgs) => Promise<unknown>;
  update: (args: QueryArgs) => Promise<unknown>;
  updateMany: (args: QueryArgs) => Promise<unknown>;
};

type SoftDeleteOptions = {
  deletedBy?: string | null;
};

type PrismaAuditContext = {
  userId: string | null;
  market?: Market | null;
  requestId?: string | null;
};

type AuditAction = "SOFT_DELETE" | "RESTORE" | "HARD_DELETE";

type RelationField = {
  targetModel: string;
  isList: boolean;
};

export const softDeleteModels = [
  "MenuItem",
  "Category",
  "Brand",
  "Outlet",
  "Kitchen",
  "DeliveryZone",
  "OutletBanner",
  "OutletOffer",
  "PromoCode",
  "GiftCard",
  "SavedAddress",
  "StaffProfile",
  "DeliveryPartnerProfile",
  "MediaAsset",
  "UserMembership",
  "User",
  "CustomerProfile",
] as const;

export type SoftDeleteModel = (typeof softDeleteModels)[number];

export type SoftDeletePrismaClient = BasePrismaClient & {
  readonly $unfiltered: BasePrismaClient;
  withUser(userId: string | null | undefined): SoftDeletePrismaClient;
};

const softDeleteModelSet = new Set<string>(
  softDeleteModels.flatMap((model) => [model, toDelegateKey(model)]),
);
const prismaAuditContext = new AsyncLocalStorage<PrismaAuditContext>();

export function runWithPrismaContext<T>(
  context: PrismaAuditContext,
  callback: () => T,
): T {
  return prismaAuditContext.run(context, callback);
}

export function runWithPrismaUser<T>(
  userId: string | null | undefined,
  callback: () => T,
): T {
  const currentContext = getPrismaContext();

  return runWithPrismaContext(
    {
      ...currentContext,
      userId: userId ?? null,
    },
    callback,
  );
}

export function getPrismaUser(): string | null {
  return getPrismaContext().userId;
}

export function getPrismaContext(): PrismaAuditContext {
  return prismaAuditContext.getStore() ?? { userId: null };
}

export function createSoftDeletePrismaClient(
  baseClient: BasePrismaClient,
  options: SoftDeleteOptions = {},
): SoftDeletePrismaClient {
  const unfilteredClient = createUnfilteredAuditPrismaClient(baseClient);
  const extendedClient = baseClient.$extends(
    Prisma.defineExtension({
      name: "repo-soft-delete",
      query: {
        $allModels: {
          async $allOperations(params: QueryParams) {
            const { model, operation, args, query } = params;

            if (!model || !isSoftDeleteModel(model)) {
              return query(args);
            }

            switch (operation) {
              case "findMany":
              case "findFirst":
              case "count":
              case "aggregate":
              case "groupBy": {
                const scopedArgs = addActiveWhere(args);
                return query(addNestedActiveRelationFilters(model, scopedArgs));
              }
              case "findUnique": {
                const { args: cleanedArgs, includeDeleted } =
                  stripIncludeDeleted(args);

                if (includeDeleted) {
                  return query(
                    addNestedActiveRelationFilters(model, cleanedArgs),
                  );
                }

                return query(
                  addNestedActiveRelationFilters(
                    model,
                    addActiveUniqueWhere(cleanedArgs),
                  ),
                );
              }
              case "delete": {
                const { args: cleanedArgs } = stripIncludeDeleted(args);
                const data = softDeleteData(options.deletedBy);
                const result = await getModelDelegate(baseClient, model).update(
                  {
                    ...cleanedArgs,
                    data,
                  },
                );

                await writeAuditLogs(baseClient, model, "SOFT_DELETE", [
                  readEntityId(result),
                ]);

                return result;
              }
              case "deleteMany": {
                const { args: cleanedArgs, includeDeleted } =
                  stripIncludeDeleted(args);
                const scopedArgs = includeDeleted
                  ? cleanedArgs
                  : addActiveWhere(cleanedArgs);
                const entityIds = await findEntityIds(
                  baseClient,
                  model,
                  scopedArgs,
                );

                const result = await getModelDelegate(
                  baseClient,
                  model,
                ).updateMany({
                  ...scopedArgs,
                  data: softDeleteData(options.deletedBy),
                });

                await writeAuditLogs(
                  baseClient,
                  model,
                  "SOFT_DELETE",
                  entityIds,
                );

                return result;
              }
              case "updateMany": {
                const scopedArgs = addActiveWhere(args);
                return query(scopedArgs);
              }
              default:
                return query(args);
            }
          },
        },
      },
    }),
  ) as unknown as SoftDeletePrismaClient;

  Object.defineProperties(extendedClient, {
    $unfiltered: {
      configurable: false,
      enumerable: false,
      get: () => unfilteredClient,
    },
    withUser: {
      configurable: false,
      enumerable: false,
      value: (userId: string | null | undefined) =>
        createSoftDeletePrismaClient(baseClient, { deletedBy: userId ?? null }),
    },
  });

  return extendedClient;
}

function createUnfilteredAuditPrismaClient(baseClient: BasePrismaClient) {
  return baseClient.$extends(
    Prisma.defineExtension({
      name: "repo-unfiltered-audit",
      query: {
        $allModels: {
          async $allOperations(params: QueryParams) {
            const { model, operation, args, query } = params;

            if (!model || !isSoftDeleteModel(model)) {
              return query(args);
            }

            switch (operation) {
              case "delete": {
                const result = await query(args);

                await writeAuditLogs(baseClient, model, "HARD_DELETE", [
                  readEntityId(result),
                ]);

                return result;
              }
              case "deleteMany": {
                const entityIds = await findEntityIds(baseClient, model, args);
                const result = await query(args);

                await writeAuditLogs(
                  baseClient,
                  model,
                  "HARD_DELETE",
                  entityIds,
                );

                return result;
              }
              case "update": {
                const auditAction = readSoftDeleteAuditAction(args.data);
                const result = await query(args);

                if (auditAction) {
                  await writeAuditLogs(baseClient, model, auditAction, [
                    readEntityId(result),
                  ]);
                }

                return result;
              }
              case "updateMany": {
                const auditAction = readSoftDeleteAuditAction(args.data);
                const entityIds = auditAction
                  ? await findEntityIds(baseClient, model, args)
                  : [];
                const result = await query(args);

                if (auditAction) {
                  await writeAuditLogs(
                    baseClient,
                    model,
                    auditAction,
                    entityIds,
                  );
                }

                return result;
              }
              default:
                return query(args);
            }
          },
        },
      },
    }),
  );
}

function addActiveWhere(args: QueryArgs): QueryArgs {
  const { args: cleanedArgs, includeDeleted } = stripIncludeDeleted(args);

  if (includeDeleted) {
    return cleanedArgs;
  }

  if (!cleanedArgs.where || Object.keys(cleanedArgs.where).length === 0) {
    return {
      ...cleanedArgs,
      where: { deletedAt: null },
    };
  }

  return {
    ...cleanedArgs,
    where: {
      AND: [{ deletedAt: null }, cleanedArgs.where],
    },
  };
}

function addActiveUniqueWhere(args: QueryArgs): QueryArgs {
  const { args: cleanedArgs, includeDeleted } = stripIncludeDeleted(args);

  if (includeDeleted) {
    return cleanedArgs;
  }

  return {
    ...cleanedArgs,
    where: {
      ...cleanedArgs.where,
      deletedAt: null,
    },
  };
}

function stripIncludeDeleted(args: QueryArgs): {
  args: QueryArgs;
  includeDeleted: boolean;
} {
  const {
    includeDeleted: topLevelIncludeDeleted,
    where: rawWhere,
    ...restArgs
  } = args;
  const { where, includeDeleted: whereIncludeDeleted } =
    stripWhereFlag(rawWhere);

  return {
    args: {
      ...restArgs,
      ...(where ? { where } : {}),
    },
    includeDeleted: Boolean(topLevelIncludeDeleted || whereIncludeDeleted),
  };
}

function stripWhereFlag(where: QueryArgs["where"]): {
  where: QueryArgs["where"];
  includeDeleted: boolean;
} {
  if (!where || !("includeDeleted" in where)) {
    return { where, includeDeleted: false };
  }

  const { includeDeleted, ...restWhere } = where;

  return {
    where: Object.keys(restWhere).length > 0 ? restWhere : undefined,
    includeDeleted: Boolean(includeDeleted),
  };
}

function addNestedActiveRelationFilters(
  model: string,
  args: QueryArgs,
): QueryArgs {
  return {
    ...args,
    ...(args.include
      ? { include: addSelectionRelationFilters(model, args.include) }
      : {}),
    ...(args.select
      ? { select: addSelectionRelationFilters(model, args.select) }
      : {}),
  };
}

function addSelectionRelationFilters(
  model: string,
  selection: unknown,
): unknown {
  if (!isPlainRecord(selection)) {
    return selection;
  }

  const relationFields = relationFieldsByModel.get(toModelKey(model));

  if (!relationFields) {
    return selection;
  }

  const nextSelection: Record<string, unknown> = { ...selection };

  for (const [fieldName, fieldSelection] of Object.entries(selection)) {
    const relationField = relationFields.get(fieldName);

    if (!relationField) {
      continue;
    }

    nextSelection[fieldName] = addRelationFieldFilters(
      relationField,
      fieldSelection,
    );
  }

  return nextSelection;
}

function addRelationFieldFilters(
  relationField: RelationField,
  fieldSelection: unknown,
): unknown {
  if (fieldSelection === false) {
    return fieldSelection;
  }

  if (fieldSelection === true) {
    return relationField.isList && isSoftDeleteModel(relationField.targetModel)
      ? { where: { deletedAt: null } }
      : fieldSelection;
  }

  if (!isPlainRecord(fieldSelection)) {
    return fieldSelection;
  }

  const nextFieldSelection: QueryArgs = {
    ...fieldSelection,
    ...(fieldSelection.include
      ? {
          include: addSelectionRelationFilters(
            relationField.targetModel,
            fieldSelection.include,
          ),
        }
      : {}),
    ...(fieldSelection.select
      ? {
          select: addSelectionRelationFilters(
            relationField.targetModel,
            fieldSelection.select,
          ),
        }
      : {}),
  };

  if (!relationField.isList || !isSoftDeleteModel(relationField.targetModel)) {
    return nextFieldSelection;
  }

  return addActiveWhere(nextFieldSelection);
}

function softDeleteData(explicitDeletedBy: string | null | undefined) {
  return {
    deletedAt: new Date(),
    deletedBy:
      explicitDeletedBy === undefined ? getPrismaUser() : explicitDeletedBy,
  };
}

function readSoftDeleteAuditAction(data: unknown): AuditAction | null {
  if (!isPlainRecord(data) || !("deletedAt" in data)) {
    return null;
  }

  const deletedAt = data.deletedAt;

  if (deletedAt === null) {
    return "RESTORE";
  }

  if (isPlainRecord(deletedAt) && "set" in deletedAt) {
    return deletedAt.set === null ? "RESTORE" : "SOFT_DELETE";
  }

  if (deletedAt !== undefined) {
    return "SOFT_DELETE";
  }

  return null;
}

async function findEntityIds(
  client: BasePrismaClient,
  model: string,
  args: QueryArgs,
): Promise<string[]> {
  const records = await getModelDelegate(client, model).findMany({
    where: args.where,
    select: { id: true },
  });

  return records.map(readEntityId).filter((id): id is string => Boolean(id));
}

function readEntityId(record: unknown): string | null {
  if (!isPlainRecord(record) || typeof record.id !== "string") {
    return null;
  }

  return record.id;
}

async function writeAuditLogs(
  client: BasePrismaClient,
  model: string,
  action: AuditAction,
  entityIds: Array<string | null>,
) {
  const ids = entityIds.filter((id): id is string => Boolean(id));

  if (ids.length === 0) {
    return;
  }

  const context = getPrismaContext();

  await client.auditLog.createMany({
    data: ids.map((entityId) => ({
      actorUserId: context.userId,
      actorType: context.userId ? "user" : "system",
      market: context.market ?? null,
      module: "soft-delete",
      action,
      entityType: toModelKey(model),
      entityId,
      requestId: context.requestId ?? null,
    })),
  });
}

function isSoftDeleteModel(model: string): boolean {
  return (
    softDeleteModelSet.has(model) || softDeleteModelSet.has(toModelKey(model))
  );
}

function getModelDelegate(
  client: BasePrismaClient,
  model: string,
): ModelDelegate {
  const delegate = (client as unknown as Record<string, ModelDelegate>)[
    toDelegateKey(model)
  ];

  if (!delegate) {
    throw new Error(`Unknown Prisma model delegate: ${model}`);
  }

  return delegate;
}

function toDelegateKey(model: string): string {
  return model.charAt(0).toLowerCase() + model.slice(1);
}

function toModelKey(model: string): string {
  return model.charAt(0).toUpperCase() + model.slice(1);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readRelationFieldsByModel() {
  const models = (Prisma as unknown as { dmmf?: PrismaDmmf }).dmmf?.datamodel
    ?.models;
  const relationFields = new Map<string, Map<string, RelationField>>();

  if (!models) {
    return relationFields;
  }

  for (const model of models) {
    const fields = new Map<string, RelationField>();

    for (const field of model.fields) {
      if (field.kind !== "object") {
        continue;
      }

      fields.set(field.name, {
        targetModel: field.type,
        isList: field.isList,
      });
    }

    relationFields.set(model.name, fields);
  }

  return relationFields;
}

type PrismaDmmf = {
  datamodel?: {
    models?: Array<{
      name: string;
      fields: Array<{
        name: string;
        kind: string;
        type: string;
        isList: boolean;
      }>;
    }>;
  };
};

const relationFieldsByModel = readRelationFieldsByModel();
