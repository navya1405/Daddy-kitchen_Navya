-- CreateEnum
CREATE TYPE "PricingRuleKind" AS ENUM ('tax', 'fee', 'donation', 'discount');

-- CreateEnum
CREATE TYPE "PricingCalculationType" AS ENUM ('percentage', 'fixed');

-- CreateEnum
CREATE TYPE "PricingRuleAppliesTo" AS ENUM ('items_after_discount', 'delivery_fee');

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "donation_minor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "fee_minor" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "pricing_rules" (
    "id" UUID NOT NULL,
    "market" "Market" NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "PricingRuleKind" NOT NULL,
    "calculation_type" "PricingCalculationType" NOT NULL,
    "rate_bps" INTEGER,
    "amount_minor" INTEGER,
    "currency_code" TEXT NOT NULL,
    "applies_to" "PricingRuleAppliesTo" NOT NULL,
    "is_taxable" BOOLEAN NOT NULL DEFAULT false,
    "is_customer_optional" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "effective_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effective_to" TIMESTAMP(3),
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pricing_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_adjustments" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "pricing_rule_id" UUID,
    "kind" "PricingRuleKind" NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "calculation_type" "PricingCalculationType" NOT NULL,
    "rate_bps" INTEGER,
    "amount_minor" INTEGER NOT NULL,
    "taxable_amount_minor" INTEGER,
    "currency_code" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pricing_rules_market_is_active_effective_from_effective_to_idx" ON "pricing_rules"("market", "is_active", "effective_from", "effective_to");

-- CreateIndex
CREATE UNIQUE INDEX "pricing_rules_market_code_key" ON "pricing_rules"("market", "code");

-- CreateIndex
CREATE INDEX "order_adjustments_order_id_idx" ON "order_adjustments"("order_id");

-- CreateIndex
CREATE INDEX "order_adjustments_pricing_rule_id_idx" ON "order_adjustments"("pricing_rule_id");

-- CreateIndex
CREATE INDEX "order_adjustments_kind_idx" ON "order_adjustments"("kind");

-- AddForeignKey
ALTER TABLE "order_adjustments" ADD CONSTRAINT "order_adjustments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_adjustments" ADD CONSTRAINT "order_adjustments_pricing_rule_id_fkey" FOREIGN KEY ("pricing_rule_id") REFERENCES "pricing_rules"("id") ON DELETE SET NULL ON UPDATE CASCADE;
