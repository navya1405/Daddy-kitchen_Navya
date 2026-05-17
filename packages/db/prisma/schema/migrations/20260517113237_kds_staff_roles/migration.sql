/*
  Warnings:

  - The values [restaurant_manager,kitchen_manager] on the enum `MembershipRole` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "MembershipRole_new" AS ENUM ('super_admin', 'owner', 'outlet_admin', 'kitchen_staff', 'counter_staff', 'delivery_staff', 'reports_viewer');
ALTER TABLE "user_memberships" ALTER COLUMN "role" TYPE "MembershipRole_new" USING ("role"::text::"MembershipRole_new");
ALTER TYPE "MembershipRole" RENAME TO "MembershipRole_old";
ALTER TYPE "MembershipRole_new" RENAME TO "MembershipRole";
DROP TYPE "public"."MembershipRole_old";
COMMIT;
