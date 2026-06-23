export {
  AdminBulkCreatePostalDeliveryZonesSchema,
  AdminCreateDeliveryZoneSchema,
  AdminUpdateDeliveryZoneSchema,
} from "@repo/shared";

import { z } from "zod";

export const deliveryZoneIdParamsSchema = z.object({
  id: z.string().uuid(),
});
