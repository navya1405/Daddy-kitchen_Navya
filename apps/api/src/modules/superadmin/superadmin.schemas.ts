import { z } from "zod";

export {
  AdminCreateOutletSchema,
  AdminGrantOutletAccessSchema,
  AdminUpdateOutletSchema,
  AdminUserSearchQuerySchema,
  BasicUserDtoSchema,
  OutletDtoSchema,
  OutletMembershipDtoSchema,
} from "@repo/shared";

export const outletIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export type OutletIdParams = z.infer<typeof outletIdParamsSchema>;
