import {
  PublicCartValidateRequestSchema,
  PublicCatalogHomeQuerySchema,
  PublicListMenuItemsQuerySchema,
  PublicHomepageBootstrapQuerySchema,
  publicKitchenSlugParamsSchema,
  publicMenuItemParamsSchema,
  publicOutletParamsSchema,
} from "@repo/shared";
import { z } from "zod";

export const PublicCatalogSearchQuerySchema =
  PublicListMenuItemsQuerySchema.and(
    z.object({ q: z.string().trim().max(80).optional() }),
  );

export {
  PublicCartValidateRequestSchema,
  PublicCatalogHomeQuerySchema,
  PublicListMenuItemsQuerySchema,
  PublicHomepageBootstrapQuerySchema,
  publicMenuItemParamsSchema,
  publicOutletParamsSchema,
  publicKitchenSlugParamsSchema,
};
