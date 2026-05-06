import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient as BasePrismaClient } from "@prisma/client";

import {
  createSoftDeletePrismaClient,
  type SoftDeletePrismaClient,
} from "./extensions/soft-delete";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to initialize Prisma.");
}

export function createPrismaClient() {
  const baseClient = new BasePrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  return createSoftDeletePrismaClient(baseClient);
}

export type PrismaClient = SoftDeletePrismaClient;
