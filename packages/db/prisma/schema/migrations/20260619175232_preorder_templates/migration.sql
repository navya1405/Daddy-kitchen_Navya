-- AlterTable
ALTER TABLE "pre_order_slots" ADD COLUMN     "template_id" UUID;

-- CreateTable
CREATE TABLE "pre_order_templates" (
    "id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "kitchen_id" UUID,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mode" "PreOrderMode" NOT NULL,
    "deposit_type" "PreOrderDepositType",
    "deposit_value_minor" INTEGER,
    "deposit_basis_points" INTEGER,
    "advance_capacity" INTEGER,
    "pay_later_capacity" INTEGER,
    "booking_cutoff_hours_before" INTEGER,
    "amendment_cutoff_hours_before" INTEGER,
    "cancellation_window_hours" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pre_order_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pre_order_template_items" (
    "id" UUID NOT NULL,
    "template_id" UUID NOT NULL,
    "menu_item_id" UUID NOT NULL,
    "mode" "PreOrderMode",
    "deposit_type" "PreOrderDepositType",
    "deposit_value_minor" INTEGER,
    "deposit_basis_points" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pre_order_template_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pre_order_templates_outlet_id_is_active_idx" ON "pre_order_templates"("outlet_id", "is_active");

-- CreateIndex
CREATE INDEX "pre_order_templates_kitchen_id_idx" ON "pre_order_templates"("kitchen_id");

-- CreateIndex
CREATE UNIQUE INDEX "pre_order_templates_outlet_id_code_key" ON "pre_order_templates"("outlet_id", "code");

-- CreateIndex
CREATE INDEX "pre_order_template_items_menu_item_id_idx" ON "pre_order_template_items"("menu_item_id");

-- CreateIndex
CREATE INDEX "pre_order_template_items_template_id_is_active_idx" ON "pre_order_template_items"("template_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "pre_order_template_items_template_id_menu_item_id_key" ON "pre_order_template_items"("template_id", "menu_item_id");

-- CreateIndex
CREATE INDEX "pre_order_slots_template_id_idx" ON "pre_order_slots"("template_id");

-- AddForeignKey
ALTER TABLE "pre_order_slots" ADD CONSTRAINT "pre_order_slots_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "pre_order_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_order_templates" ADD CONSTRAINT "pre_order_templates_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_order_templates" ADD CONSTRAINT "pre_order_templates_kitchen_id_fkey" FOREIGN KEY ("kitchen_id") REFERENCES "kitchens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_order_template_items" ADD CONSTRAINT "pre_order_template_items_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "pre_order_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_order_template_items" ADD CONSTRAINT "pre_order_template_items_menu_item_id_fkey" FOREIGN KEY ("menu_item_id") REFERENCES "menu_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
