import { readEnv, resolveSoftDeleteRetentionPolicy } from "@repo/config";
import {
  getPrismaContext,
  prisma,
  type AuditActorType,
  type Market,
} from "@repo/db";

import { logger } from "@/lib/logger.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION_JOB_INTERVAL_MS = DAY_MS;
const PURGE_BATCH_SIZE = 100;

const tierBDelegates = [
  "menuItem",
  "category",
  "brand",
  "outlet",
  "kitchen",
  "deliveryZone",
  "outletBanner",
  "promoCode",
  "giftCard",
  "savedAddress",
  "staffProfile",
  "deliveryPartnerProfile",
  "mediaAsset",
  "userMembership",
] as const;

type RetentionResult = {
  market: Market;
  anonymizedUsers: number;
  anonymizedCustomerProfiles: number;
  purgedRows: number;
  retainedRows: number;
};

type SoftDeleteDelegate = {
  findMany(args: Record<string, unknown>): Promise<Array<{ id: string }>>;
  delete(args: Record<string, unknown>): Promise<unknown>;
  update(args: Record<string, unknown>): Promise<unknown>;
  updateMany(args: Record<string, unknown>): Promise<{ count: number }>;
};

let retentionJobTimer: NodeJS.Timeout | null = null;

export async function runSoftDeleteRetention(
  market: Market,
  now = new Date(),
): Promise<RetentionResult> {
  const policy = resolveSoftDeleteRetentionPolicy(market);
  const anonymizeCutoff = subtractDays(now, policy.anonymizeAfterDays);
  const purgeCutoff = subtractDays(now, policy.purgeAfterDays);

  const anonymizedUsers = await anonymizeDeletedUsers(anonymizeCutoff, now);
  const anonymizedCustomerProfiles = await anonymizeDeletedCustomerProfiles(
    anonymizeCutoff,
    now,
  );
  const { purgedRows, retainedRows } = await purgeExpiredTierBRows(purgeCutoff);

  const result = {
    market,
    anonymizedUsers,
    anonymizedCustomerProfiles,
    purgedRows,
    retainedRows,
  };

  logger.info(
    {
      event: "soft_delete.retention.completed",
      ...result,
    },
    "soft_delete.retention.completed",
  );

  return result;
}

export function runSoftDeleteRetentionJob(market?: Market) {
  const env = readEnv();
  const resolvedMarket = market ?? env.APP_MARKET;

  runRetentionOnce(resolvedMarket);

  if (retentionJobTimer) {
    return retentionJobTimer;
  }

  retentionJobTimer = setInterval(() => {
    runRetentionOnce(resolvedMarket);
  }, RETENTION_JOB_INTERVAL_MS);
  retentionJobTimer.unref();

  return retentionJobTimer;
}

export function stopSoftDeleteRetentionJob() {
  if (!retentionJobTimer) {
    return;
  }

  clearInterval(retentionJobTimer);
  retentionJobTimer = null;
}

export async function eraseUserPersonalData(userId: string, now = new Date()) {
  await prisma.$transaction(async (tx) => {
    const [customerProfiles, savedAddresses, memberships] = await Promise.all([
      tx.customerProfile.findMany({
        where: { userId, deletedAt: null },
        select: { id: true },
      }),
      tx.savedAddress.findMany({
        where: { userId, deletedAt: null },
        select: { id: true },
      }),
      tx.userMembership.findMany({
        where: { userId, deletedAt: null },
        select: { id: true },
      }),
    ]);

    await tx.session.deleteMany({ where: { userId } });
    await tx.account.deleteMany({ where: { userId } });

    await tx.customerProfile.updateMany({
      where: { userId, deletedAt: null },
      data: { deletedAt: now, deletedBy: userId },
    });
    await tx.savedAddress.updateMany({
      where: { userId, deletedAt: null },
      data: { deletedAt: now, deletedBy: userId },
    });
    await tx.userMembership.updateMany({
      where: { userId, deletedAt: null },
      data: { deletedAt: now, deletedBy: userId, isActive: false },
    });
    await tx.user.update({
      where: { id: userId },
      data: { deletedAt: now, deletedBy: userId },
    });
    await tx.auditLog.createMany({
      data: createErasureSoftDeleteAuditRows([
        {
          entityType: "CustomerProfile",
          ids: customerProfiles.map(({ id }) => id),
        },
        { entityType: "SavedAddress", ids: savedAddresses.map(({ id }) => id) },
        { entityType: "UserMembership", ids: memberships.map(({ id }) => id) },
        { entityType: "User", ids: [userId] },
      ]),
    });
  });

  await anonymizeUser(userId, now);

  return { success: true, anonymized: true };
}

function createErasureSoftDeleteAuditRows(
  entities: Array<{ entityType: string; ids: string[] }>,
) {
  const context = getPrismaContext();
  const actorType: AuditActorType = context.userId ? "user" : "system";

  return entities.flatMap(({ entityType, ids }) =>
    ids.map((entityId) => ({
      actorUserId: context.userId,
      actorType,
      market: context.market ?? null,
      module: "soft-delete",
      action: "SOFT_DELETE",
      entityType,
      entityId,
      requestId: context.requestId ?? null,
    })),
  );
}

async function anonymizeDeletedUsers(cutoff: Date, now: Date) {
  const users = await prisma.$unfiltered.user.findMany({
    where: {
      deletedAt: { lt: cutoff },
      anonymizedAt: null,
    },
    select: { id: true },
    orderBy: { deletedAt: "asc" },
    take: PURGE_BATCH_SIZE,
  });

  for (const user of users) {
    await anonymizeUser(user.id, now);
  }

  return users.length;
}

async function anonymizeUser(userId: string, now: Date) {
  await prisma.$unfiltered.user.update({
    where: { id: userId },
    data: {
      name: "Deleted user",
      email: `deleted+${userId}@daddyskitchen.invalid`,
      emailVerified: false,
      image: null,
      anonymizedAt: now,
    },
  });

  await prisma.$unfiltered.customerProfile.updateMany({
    where: { userId, anonymizedAt: null },
    data: anonymizedCustomerProfileData(now),
  });
}

async function anonymizeDeletedCustomerProfiles(cutoff: Date, now: Date) {
  const result = await prisma.$unfiltered.customerProfile.updateMany({
    where: {
      deletedAt: { lt: cutoff },
      anonymizedAt: null,
    },
    data: anonymizedCustomerProfileData(now),
  });

  return result.count;
}

function anonymizedCustomerProfileData(now: Date) {
  return {
    phone: null,
    preferredRegionCode: null,
    marketingOptIn: false,
    anonymizedAt: now,
  };
}

async function purgeExpiredTierBRows(cutoff: Date) {
  let purgedRows = 0;
  let retainedRows = 0;

  for (const delegateName of tierBDelegates) {
    const delegate = readSoftDeleteDelegate(delegateName);
    const rows = await delegate.findMany({
      where: { deletedAt: { lt: cutoff } },
      select: { id: true },
      orderBy: { deletedAt: "asc" },
      take: PURGE_BATCH_SIZE,
    });

    for (const row of rows) {
      try {
        await delegate.delete({ where: { id: row.id } });
        purgedRows += 1;
      } catch (error) {
        retainedRows += 1;
        logger.debug(
          {
            event: "soft_delete.retention.purge_retained",
            model: delegateName,
            entityId: row.id,
            err: error,
          },
          "soft_delete.retention.purge_retained",
        );
      }
    }
  }

  return { purgedRows, retainedRows };
}

function runRetentionOnce(market: Market) {
  void runSoftDeleteRetention(market).catch((error) => {
    logger.error(
      {
        event: "soft_delete.retention.failed",
        market,
        err: error,
      },
      "soft_delete.retention.failed",
    );
  });
}

function readSoftDeleteDelegate(delegateName: (typeof tierBDelegates)[number]) {
  const delegate = (
    prisma.$unfiltered as unknown as Record<string, SoftDeleteDelegate>
  )[delegateName];

  if (!delegate) {
    throw new Error(`Unknown Prisma delegate: ${delegateName}`);
  }

  return delegate;
}

function subtractDays(date: Date, days: number) {
  return new Date(date.getTime() - days * DAY_MS);
}
