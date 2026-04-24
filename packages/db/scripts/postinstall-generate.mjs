/**
 * After `pnpm install`, ensure the Prisma client exists so apps that import
 * `@repo/db` (e.g. Next.js with `transpilePackages`) do not fail on
 * "Cannot find module '.prisma/client/default'".
 *
 * `prisma generate` only needs a syntactically valid URL for the datasource;
 * it does not connect to the database.
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const dbRoot = join(scriptDir, "..");

if (!process.env.DATABASE_URL?.trim()) {
  process.env.DATABASE_URL =
    "postgresql://127.0.0.1:5432/daddys_kitchen_prisma_generate_placeholder";
}

const result = spawnSync("pnpm", ["exec", "prisma", "generate"], {
  cwd: dbRoot,
  stdio: "inherit",
  shell: true,
  env: process.env,
});

process.exit(result.status === 0 ? 0 : 1);
