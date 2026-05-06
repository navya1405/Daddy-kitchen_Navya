import { createPrismaClient, type PrismaClient } from "./client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export { createPrismaClient } from "./client";
export {
  getPrismaContext,
  getPrismaUser,
  runWithPrismaContext,
  runWithPrismaUser,
  softDeleteModels,
} from "./extensions/soft-delete";
export { Prisma } from "@prisma/client";
export type { PrismaClient } from "./client";
export type {
  SoftDeleteModel,
  SoftDeletePrismaClient,
} from "./extensions/soft-delete";
export type * from "@prisma/client";
