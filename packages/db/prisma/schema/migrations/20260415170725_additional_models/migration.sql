/*
  Warnings:

  - A unique constraint covering the columns `[outlet_id,brand_id]` on the table `kitchens` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `brand_id` to the `categories` table without a default value. This is not possible if the table is not empty.
  - Added the required column `brand_id` to the `kitchens` table without a default value. This is not possible if the table is not empty.
  - Added the required column `brand_id` to the `menu_items` table without a default value. This is not possible if the table is not empty.
  - Added the required column `currency_code` to the `menu_items` table without a default value. This is not possible if the table is not empty.
  - Added the required column `food_type` to the `menu_items` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "FulfillmentType" AS ENUM ('delivery', 'pickup', 'walk_in');

-- CreateEnum
CREATE TYPE "OrderSource" AS ENUM ('customer_web', 'admin_portal', 'counter', 'manual');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('placed', 'confirmed', 'amended', 'preparing', 'ready', 'dispatched', 'delivered', 'collected', 'completed', 'cancelled', 'refunded');

-- CreateEnum
CREATE TYPE "PreOrderMode" AS ENUM ('advance', 'pay_later', 'both');

-- CreateEnum
CREATE TYPE "PreOrderDepositType" AS ENUM ('fixed_amount', 'percentage');

-- CreateEnum
CREATE TYPE "PaymentType" AS ENUM ('full', 'advance', 'remaining', 'amendment', 'gift_card', 'complimentary');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('pending', 'completed', 'failed', 'refunded');

-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('pending', 'completed', 'failed');

-- CreateEnum
CREATE TYPE "PromoCodeType" AS ENUM ('promo', 'corporate');

-- CreateEnum
CREATE TYPE "PromoDiscountType" AS ENUM ('fixed_amount', 'percentage', 'free_delivery');

-- CreateEnum
CREATE TYPE "GiftCardStatus" AS ENUM ('active', 'exhausted', 'expired', 'cancelled');

-- CreateEnum
CREATE TYPE "GiftCardLedgerEntryType" AS ENUM ('purchase', 'redemption', 'refund', 'adjustment', 'complimentary');

-- CreateEnum
CREATE TYPE "DeliveryStatus" AS ENUM ('pending', 'assigned', 'accepted', 'picked_up', 'en_route', 'delivered', 'failed', 'cancelled');

-- CreateEnum
CREATE TYPE "DeliveryZoneType" AS ENUM ('postal_code', 'radius', 'polygon');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('email', 'sms', 'push', 'in_app');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('pending', 'sent', 'failed', 'cancelled');

-- CreateEnum
CREATE TYPE "FeedbackStatus" AS ENUM ('pending', 'responded', 'hidden');

-- CreateEnum
CREATE TYPE "AuditActorType" AS ENUM ('user', 'system');

-- CreateEnum
CREATE TYPE "DeliveryVehicleType" AS ENUM ('bicycle', 'scooter', 'motorcycle', 'car', 'van', 'on_foot');

-- CreateEnum
CREATE TYPE "MenuItemFoodType" AS ENUM ('veg', 'contains_egg', 'non_veg');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "MembershipRole" ADD VALUE 'owner';
ALTER TYPE "MembershipRole" ADD VALUE 'restaurant_manager';
ALTER TYPE "MembershipRole" ADD VALUE 'kitchen_manager';
ALTER TYPE "MembershipRole" ADD VALUE 'reports_viewer';

-- DropIndex
DROP INDEX "kitchens_outlet_id_idx";

-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "brand_id" UUID NOT NULL,
ADD COLUMN     "description" TEXT;

-- AlterTable
ALTER TABLE "kitchens" ADD COLUMN     "accepts_instant" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "accepts_pre_orders" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "brand_id" UUID NOT NULL,
ADD COLUMN     "operating_hours" JSONB,
ADD COLUMN     "prep_lead_time_minutes" INTEGER,
ADD COLUMN     "station_code" TEXT;

-- AlterTable
ALTER TABLE "menu_items" ADD COLUMN     "allergens" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "available_from_date" DATE,
ADD COLUMN     "available_to_date" DATE,
ADD COLUMN     "brand_id" UUID NOT NULL,
ADD COLUMN     "calories" INTEGER,
ADD COLUMN     "compare_at_minor" INTEGER,
ADD COLUMN     "currency_code" TEXT NOT NULL,
ADD COLUMN     "dietary_tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "food_type" "MenuItemFoodType" NOT NULL,
ADD COLUMN     "image_url" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_pre_order_only" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pre_order_mode" "PreOrderMode",
ADD COLUMN     "sku" TEXT;

-- AlterTable
ALTER TABLE "outlets" ADD COLUMN     "default_delivery_radius_km" DECIMAL(6,2),
ADD COLUMN     "email" TEXT,
ADD COLUMN     "latitude" DECIMAL(9,6),
ADD COLUMN     "longitude" DECIMAL(9,6),
ADD COLUMN     "operating_hours" JSONB,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "postal_code" TEXT,
ADD COLUMN     "timezone" TEXT;

-- CreateTable
CREATE TABLE "customer_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "phone" TEXT,
    "preferred_region_code" TEXT,
    "marketing_opt_in" BOOLEAN NOT NULL DEFAULT false,
    "last_order_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_addresses" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "market" "Market" NOT NULL,
    "label" TEXT NOT NULL,
    "recipient_name" TEXT NOT NULL,
    "phone" TEXT,
    "address_line_1" TEXT NOT NULL,
    "address_line_2" TEXT,
    "locality" TEXT,
    "city" TEXT,
    "state" TEXT,
    "country_code" TEXT NOT NULL,
    "postal_code" TEXT NOT NULL,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "delivery_instructions" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saved_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "employee_code" TEXT,
    "phone" TEXT,
    "job_title" TEXT,
    "joined_at" TIMESTAMP(3),
    "emergency_contact_name" TEXT,
    "emergency_contact_phone" TEXT,
    "notes" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "staff_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delivery_partner_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "vehicle_type" "DeliveryVehicleType",
    "vehicle_registration" TEXT,
    "license_number" TEXT,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "delivery_partner_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delivery_assignments" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "partner_user_id" UUID,
    "assigned_by_user_id" UUID,
    "status" "DeliveryStatus" NOT NULL DEFAULT 'pending',
    "notes" TEXT,
    "assigned_at" TIMESTAMP(3),
    "accepted_at" TIMESTAMP(3),
    "picked_up_at" TIMESTAMP(3),
    "delivered_at" TIMESTAMP(3),
    "failed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "delivery_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "order_id" UUID,
    "channel" "NotificationChannel" NOT NULL,
    "template_key" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "subject" TEXT,
    "status" "NotificationStatus" NOT NULL DEFAULT 'pending',
    "payload" JSONB,
    "error_message" TEXT,
    "sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_feedback" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "user_id" UUID,
    "outlet_id" UUID NOT NULL,
    "brand_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "review_text" TEXT,
    "status" "FeedbackStatus" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_feedback_items" (
    "id" UUID NOT NULL,
    "feedback_id" UUID NOT NULL,
    "order_item_id" UUID,
    "menu_item_id" UUID,
    "rating" INTEGER NOT NULL,
    "review_text" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_feedback_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback_replies" (
    "id" UUID NOT NULL,
    "feedback_id" UUID NOT NULL,
    "user_id" UUID,
    "message" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feedback_replies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_configs" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "description" TEXT,
    "value" JSONB NOT NULL,
    "updated_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_user_id" UUID,
    "actor_type" "AuditActorType" NOT NULL DEFAULT 'user',
    "outlet_id" UUID,
    "market" "Market",
    "module" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity_type" TEXT,
    "entity_id" TEXT,
    "request_id" TEXT,
    "payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL,
    "public_id" TEXT NOT NULL,
    "user_id" UUID,
    "outlet_id" UUID NOT NULL,
    "promo_code_id" UUID,
    "delivery_zone_id" UUID,
    "saved_address_id" UUID,
    "market" "Market" NOT NULL,
    "source" "OrderSource" NOT NULL DEFAULT 'customer_web',
    "status" "OrderStatus" NOT NULL DEFAULT 'placed',
    "fulfillment_type" "FulfillmentType" NOT NULL,
    "is_guest" BOOLEAN NOT NULL DEFAULT false,
    "currency_code" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_email" TEXT,
    "customer_phone" TEXT,
    "customer_note" TEXT,
    "internal_note" TEXT,
    "customer_region_code" TEXT,
    "customer_region_label" TEXT,
    "delivery_recipient" TEXT,
    "delivery_phone" TEXT,
    "address_line_1" TEXT,
    "address_line_2" TEXT,
    "locality" TEXT,
    "city" TEXT,
    "state" TEXT,
    "country_code" TEXT,
    "postal_code" TEXT,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "delivery_instructions" TEXT,
    "scheduled_for" TIMESTAMP(3),
    "subtotal_minor" INTEGER NOT NULL,
    "delivery_fee_minor" INTEGER NOT NULL DEFAULT 0,
    "tax_minor" INTEGER NOT NULL DEFAULT 0,
    "discount_minor" INTEGER NOT NULL DEFAULT 0,
    "gift_card_minor" INTEGER NOT NULL DEFAULT 0,
    "total_minor" INTEGER NOT NULL,
    "paid_minor" INTEGER NOT NULL DEFAULT 0,
    "balance_due_minor" INTEGER NOT NULL DEFAULT 0,
    "placed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmed_at" TIMESTAMP(3),
    "ready_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "menu_item_id" UUID,
    "category_id" UUID,
    "brand_id" UUID NOT NULL,
    "kitchen_id" UUID,
    "sku" TEXT,
    "brand_name" TEXT NOT NULL,
    "category_name" TEXT,
    "item_name" TEXT NOT NULL,
    "description" TEXT,
    "quantity" INTEGER NOT NULL,
    "unit_price_minor" INTEGER NOT NULL,
    "line_total_minor" INTEGER NOT NULL,
    "note" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_status_logs" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "actor_user_id" UUID,
    "status" "OrderStatus" NOT NULL,
    "note" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_status_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pre_orders" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "slot_id" UUID,
    "mode" "PreOrderMode" NOT NULL,
    "fulfillment_date" DATE NOT NULL,
    "advance_due_minor" INTEGER NOT NULL DEFAULT 0,
    "amendment_cutoff_at" TIMESTAMP(3),
    "reconfirmed_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pre_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pre_order_slots" (
    "id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "kitchen_id" UUID,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fulfillment_date" DATE NOT NULL,
    "order_cutoff_at" TIMESTAMP(3),
    "amendment_cutoff_at" TIMESTAMP(3),
    "cancellation_window_hours" INTEGER,
    "advance_capacity" INTEGER,
    "pay_later_capacity" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pre_order_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pre_order_slot_items" (
    "id" UUID NOT NULL,
    "slot_id" UUID NOT NULL,
    "menu_item_id" UUID NOT NULL,
    "mode" "PreOrderMode" NOT NULL,
    "deposit_type" "PreOrderDepositType",
    "deposit_value_minor" INTEGER,
    "deposit_basis_points" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pre_order_slot_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_amendments" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "amended_by_user_id" UUID,
    "reason" TEXT,
    "previous_total_minor" INTEGER NOT NULL,
    "new_total_minor" INTEGER NOT NULL,
    "payment_adjustment_minor" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_amendments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brands" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "logo_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delivery_zones" (
    "id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "market" "Market" NOT NULL,
    "type" "DeliveryZoneType" NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "radius_km" DECIMAL(6,2),
    "polygon" JSONB,
    "fee_minor" INTEGER NOT NULL DEFAULT 0,
    "minimum_order_minor" INTEGER NOT NULL DEFAULT 0,
    "estimated_minutes" INTEGER,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "delivery_zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "type" "PaymentType" NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'pending',
    "gateway" TEXT NOT NULL,
    "amount_minor" INTEGER NOT NULL,
    "currency_code" TEXT NOT NULL,
    "gateway_reference" TEXT,
    "external_reference" TEXT,
    "failure_code" TEXT,
    "failure_message" TEXT,
    "metadata" JSONB,
    "paid_at" TIMESTAMP(3),
    "refunded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refunds" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "created_by_user_id" UUID,
    "status" "RefundStatus" NOT NULL DEFAULT 'pending',
    "amount_minor" INTEGER NOT NULL,
    "reason" TEXT,
    "gateway_reference" TEXT,
    "processed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "refunds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gift_cards" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "purchaser_user_id" UUID,
    "recipient_name" TEXT,
    "recipient_email" TEXT,
    "initial_balance_minor" INTEGER NOT NULL,
    "current_balance_minor" INTEGER NOT NULL,
    "currency_code" TEXT NOT NULL,
    "market" "Market" NOT NULL,
    "status" "GiftCardStatus" NOT NULL DEFAULT 'active',
    "expires_at" TIMESTAMP(3),
    "purchased_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gift_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gift_card_ledger" (
    "id" UUID NOT NULL,
    "gift_card_id" UUID NOT NULL,
    "order_id" UUID,
    "payment_id" UUID,
    "actor_user_id" UUID,
    "entry_type" "GiftCardLedgerEntryType" NOT NULL,
    "amount_minor" INTEGER NOT NULL,
    "balance_after_minor" INTEGER NOT NULL,
    "note" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gift_card_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promo_codes" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "type" "PromoCodeType" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "organization_name" TEXT,
    "discount_type" "PromoDiscountType" NOT NULL,
    "amount_minor" INTEGER,
    "percentage_basis_points" INTEGER,
    "max_discount_minor" INTEGER,
    "minimum_order_minor" INTEGER,
    "usage_limit" INTEGER,
    "per_user_limit" INTEGER,
    "market" "Market",
    "outlet_id" UUID,
    "brand_id" UUID,
    "valid_from" TIMESTAMP(3) NOT NULL,
    "valid_to" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promo_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promo_usages" (
    "id" UUID NOT NULL,
    "promo_code_id" UUID NOT NULL,
    "user_id" UUID,
    "order_id" UUID NOT NULL,
    "discount_minor" INTEGER NOT NULL,
    "used_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "promo_usages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "customer_profiles_user_id_key" ON "customer_profiles"("user_id");

-- CreateIndex
CREATE INDEX "saved_addresses_user_id_idx" ON "saved_addresses"("user_id");

-- CreateIndex
CREATE INDEX "saved_addresses_market_postal_code_idx" ON "saved_addresses"("market", "postal_code");

-- CreateIndex
CREATE UNIQUE INDEX "staff_profiles_user_id_key" ON "staff_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "staff_profiles_employee_code_key" ON "staff_profiles"("employee_code");

-- CreateIndex
CREATE UNIQUE INDEX "delivery_partner_profiles_user_id_key" ON "delivery_partner_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "delivery_assignments_order_id_key" ON "delivery_assignments"("order_id");

-- CreateIndex
CREATE INDEX "delivery_assignments_outlet_id_status_idx" ON "delivery_assignments"("outlet_id", "status");

-- CreateIndex
CREATE INDEX "delivery_assignments_partner_user_id_idx" ON "delivery_assignments"("partner_user_id");

-- CreateIndex
CREATE INDEX "delivery_assignments_assigned_by_user_id_idx" ON "delivery_assignments"("assigned_by_user_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_idx" ON "notifications"("user_id");

-- CreateIndex
CREATE INDEX "notifications_order_id_idx" ON "notifications"("order_id");

-- CreateIndex
CREATE INDEX "notifications_status_channel_idx" ON "notifications"("status", "channel");

-- CreateIndex
CREATE INDEX "customer_feedback_user_id_idx" ON "customer_feedback"("user_id");

-- CreateIndex
CREATE INDEX "customer_feedback_outlet_id_idx" ON "customer_feedback"("outlet_id");

-- CreateIndex
CREATE INDEX "customer_feedback_brand_id_idx" ON "customer_feedback"("brand_id");

-- CreateIndex
CREATE UNIQUE INDEX "customer_feedback_order_id_brand_id_key" ON "customer_feedback"("order_id", "brand_id");

-- CreateIndex
CREATE INDEX "customer_feedback_items_feedback_id_created_at_idx" ON "customer_feedback_items"("feedback_id", "created_at");

-- CreateIndex
CREATE INDEX "customer_feedback_items_order_item_id_idx" ON "customer_feedback_items"("order_item_id");

-- CreateIndex
CREATE INDEX "customer_feedback_items_menu_item_id_idx" ON "customer_feedback_items"("menu_item_id");

-- CreateIndex
CREATE INDEX "feedback_replies_feedback_id_created_at_idx" ON "feedback_replies"("feedback_id", "created_at");

-- CreateIndex
CREATE INDEX "feedback_replies_user_id_idx" ON "feedback_replies"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "platform_configs_key_key" ON "platform_configs"("key");

-- CreateIndex
CREATE INDEX "platform_configs_updated_by_user_id_idx" ON "platform_configs"("updated_by_user_id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_idx" ON "audit_logs"("actor_user_id");

-- CreateIndex
CREATE INDEX "audit_logs_outlet_id_idx" ON "audit_logs"("outlet_id");

-- CreateIndex
CREATE INDEX "audit_logs_module_created_at_idx" ON "audit_logs"("module", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "orders_public_id_key" ON "orders"("public_id");

-- CreateIndex
CREATE INDEX "orders_user_id_idx" ON "orders"("user_id");

-- CreateIndex
CREATE INDEX "orders_outlet_id_placed_at_idx" ON "orders"("outlet_id", "placed_at");

-- CreateIndex
CREATE INDEX "orders_status_idx" ON "orders"("status");

-- CreateIndex
CREATE INDEX "orders_market_idx" ON "orders"("market");

-- CreateIndex
CREATE INDEX "orders_fulfillment_type_idx" ON "orders"("fulfillment_type");

-- CreateIndex
CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");

-- CreateIndex
CREATE INDEX "order_items_brand_id_idx" ON "order_items"("brand_id");

-- CreateIndex
CREATE INDEX "order_items_menu_item_id_idx" ON "order_items"("menu_item_id");

-- CreateIndex
CREATE INDEX "order_status_logs_order_id_created_at_idx" ON "order_status_logs"("order_id", "created_at");

-- CreateIndex
CREATE INDEX "order_status_logs_actor_user_id_idx" ON "order_status_logs"("actor_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "pre_orders_order_id_key" ON "pre_orders"("order_id");

-- CreateIndex
CREATE INDEX "pre_orders_fulfillment_date_idx" ON "pre_orders"("fulfillment_date");

-- CreateIndex
CREATE INDEX "pre_orders_slot_id_idx" ON "pre_orders"("slot_id");

-- CreateIndex
CREATE INDEX "pre_order_slots_outlet_id_fulfillment_date_idx" ON "pre_order_slots"("outlet_id", "fulfillment_date");

-- CreateIndex
CREATE INDEX "pre_order_slots_kitchen_id_fulfillment_date_idx" ON "pre_order_slots"("kitchen_id", "fulfillment_date");

-- CreateIndex
CREATE UNIQUE INDEX "pre_order_slots_outlet_id_code_key" ON "pre_order_slots"("outlet_id", "code");

-- CreateIndex
CREATE INDEX "pre_order_slot_items_menu_item_id_idx" ON "pre_order_slot_items"("menu_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "pre_order_slot_items_slot_id_menu_item_id_key" ON "pre_order_slot_items"("slot_id", "menu_item_id");

-- CreateIndex
CREATE INDEX "order_amendments_order_id_created_at_idx" ON "order_amendments"("order_id", "created_at");

-- CreateIndex
CREATE INDEX "order_amendments_amended_by_user_id_idx" ON "order_amendments"("amended_by_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "brands_code_key" ON "brands"("code");

-- CreateIndex
CREATE UNIQUE INDEX "brands_slug_key" ON "brands"("slug");

-- CreateIndex
CREATE INDEX "delivery_zones_market_code_idx" ON "delivery_zones"("market", "code");

-- CreateIndex
CREATE INDEX "delivery_zones_outlet_id_is_active_idx" ON "delivery_zones"("outlet_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "delivery_zones_outlet_id_code_key" ON "delivery_zones"("outlet_id", "code");

-- CreateIndex
CREATE INDEX "payments_order_id_created_at_idx" ON "payments"("order_id", "created_at");

-- CreateIndex
CREATE INDEX "payments_status_idx" ON "payments"("status");

-- CreateIndex
CREATE INDEX "refunds_payment_id_idx" ON "refunds"("payment_id");

-- CreateIndex
CREATE INDEX "refunds_order_id_idx" ON "refunds"("order_id");

-- CreateIndex
CREATE INDEX "refunds_created_by_user_id_idx" ON "refunds"("created_by_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "gift_cards_code_key" ON "gift_cards"("code");

-- CreateIndex
CREATE INDEX "gift_cards_purchaser_user_id_idx" ON "gift_cards"("purchaser_user_id");

-- CreateIndex
CREATE INDEX "gift_cards_market_status_idx" ON "gift_cards"("market", "status");

-- CreateIndex
CREATE INDEX "gift_card_ledger_gift_card_id_created_at_idx" ON "gift_card_ledger"("gift_card_id", "created_at");

-- CreateIndex
CREATE INDEX "gift_card_ledger_order_id_idx" ON "gift_card_ledger"("order_id");

-- CreateIndex
CREATE INDEX "gift_card_ledger_payment_id_idx" ON "gift_card_ledger"("payment_id");

-- CreateIndex
CREATE INDEX "gift_card_ledger_actor_user_id_idx" ON "gift_card_ledger"("actor_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "promo_codes_code_key" ON "promo_codes"("code");

-- CreateIndex
CREATE INDEX "promo_codes_market_is_active_idx" ON "promo_codes"("market", "is_active");

-- CreateIndex
CREATE INDEX "promo_codes_outlet_id_idx" ON "promo_codes"("outlet_id");

-- CreateIndex
CREATE INDEX "promo_codes_brand_id_idx" ON "promo_codes"("brand_id");

-- CreateIndex
CREATE UNIQUE INDEX "promo_usages_order_id_key" ON "promo_usages"("order_id");

-- CreateIndex
CREATE INDEX "promo_usages_promo_code_id_idx" ON "promo_usages"("promo_code_id");

-- CreateIndex
CREATE INDEX "promo_usages_user_id_idx" ON "promo_usages"("user_id");

-- CreateIndex
CREATE INDEX "categories_brand_id_idx" ON "categories"("brand_id");

-- CreateIndex
CREATE INDEX "kitchens_brand_id_idx" ON "kitchens"("brand_id");

-- CreateIndex
CREATE UNIQUE INDEX "kitchens_outlet_id_brand_id_key" ON "kitchens"("outlet_id", "brand_id");

-- CreateIndex
CREATE INDEX "menu_items_brand_id_idx" ON "menu_items"("brand_id");

-- CreateIndex
CREATE INDEX "outlets_status_idx" ON "outlets"("status");

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_profiles" ADD CONSTRAINT "customer_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_addresses" ADD CONSTRAINT "saved_addresses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_profiles" ADD CONSTRAINT "staff_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_partner_profiles" ADD CONSTRAINT "delivery_partner_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_assignments" ADD CONSTRAINT "delivery_assignments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_assignments" ADD CONSTRAINT "delivery_assignments_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_assignments" ADD CONSTRAINT "delivery_assignments_partner_user_id_fkey" FOREIGN KEY ("partner_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_assignments" ADD CONSTRAINT "delivery_assignments_assigned_by_user_id_fkey" FOREIGN KEY ("assigned_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_feedback" ADD CONSTRAINT "customer_feedback_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_feedback" ADD CONSTRAINT "customer_feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_feedback" ADD CONSTRAINT "customer_feedback_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_feedback" ADD CONSTRAINT "customer_feedback_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_feedback_items" ADD CONSTRAINT "customer_feedback_items_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "customer_feedback"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_feedback_items" ADD CONSTRAINT "customer_feedback_items_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_feedback_items" ADD CONSTRAINT "customer_feedback_items_menu_item_id_fkey" FOREIGN KEY ("menu_item_id") REFERENCES "menu_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_replies" ADD CONSTRAINT "feedback_replies_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "customer_feedback"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback_replies" ADD CONSTRAINT "feedback_replies_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_configs" ADD CONSTRAINT "platform_configs_updated_by_user_id_fkey" FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_promo_code_id_fkey" FOREIGN KEY ("promo_code_id") REFERENCES "promo_codes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_delivery_zone_id_fkey" FOREIGN KEY ("delivery_zone_id") REFERENCES "delivery_zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_saved_address_id_fkey" FOREIGN KEY ("saved_address_id") REFERENCES "saved_addresses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_menu_item_id_fkey" FOREIGN KEY ("menu_item_id") REFERENCES "menu_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_kitchen_id_fkey" FOREIGN KEY ("kitchen_id") REFERENCES "kitchens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_status_logs" ADD CONSTRAINT "order_status_logs_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_status_logs" ADD CONSTRAINT "order_status_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_orders" ADD CONSTRAINT "pre_orders_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_orders" ADD CONSTRAINT "pre_orders_slot_id_fkey" FOREIGN KEY ("slot_id") REFERENCES "pre_order_slots"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_order_slots" ADD CONSTRAINT "pre_order_slots_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_order_slots" ADD CONSTRAINT "pre_order_slots_kitchen_id_fkey" FOREIGN KEY ("kitchen_id") REFERENCES "kitchens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_order_slot_items" ADD CONSTRAINT "pre_order_slot_items_slot_id_fkey" FOREIGN KEY ("slot_id") REFERENCES "pre_order_slots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_order_slot_items" ADD CONSTRAINT "pre_order_slot_items_menu_item_id_fkey" FOREIGN KEY ("menu_item_id") REFERENCES "menu_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_amendments" ADD CONSTRAINT "order_amendments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_amendments" ADD CONSTRAINT "order_amendments_amended_by_user_id_fkey" FOREIGN KEY ("amended_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchens" ADD CONSTRAINT "kitchens_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_zones" ADD CONSTRAINT "delivery_zones_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_cards" ADD CONSTRAINT "gift_cards_purchaser_user_id_fkey" FOREIGN KEY ("purchaser_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_card_ledger" ADD CONSTRAINT "gift_card_ledger_gift_card_id_fkey" FOREIGN KEY ("gift_card_id") REFERENCES "gift_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_card_ledger" ADD CONSTRAINT "gift_card_ledger_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_card_ledger" ADD CONSTRAINT "gift_card_ledger_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_card_ledger" ADD CONSTRAINT "gift_card_ledger_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_codes" ADD CONSTRAINT "promo_codes_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_codes" ADD CONSTRAINT "promo_codes_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_usages" ADD CONSTRAINT "promo_usages_promo_code_id_fkey" FOREIGN KEY ("promo_code_id") REFERENCES "promo_codes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_usages" ADD CONSTRAINT "promo_usages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_usages" ADD CONSTRAINT "promo_usages_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
