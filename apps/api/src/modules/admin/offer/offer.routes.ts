import { Router, type Router as ExpressRouter } from "express";

import { revalidatePublicCacheOnMutation } from "@/middleware/revalidate-public.js";
import { validate } from "@/middleware/validate.js";
import {
  createAdminOfferController,
  deleteAdminOfferController,
  listAdminOffersController,
  updateAdminOfferController,
} from "@/modules/admin/offer/offer.controller.js";
import {
  AdminCreateOfferSchema,
  AdminUpdateOfferSchema,
  adminOfferIdParamsSchema,
} from "@/modules/admin/offer/offer.schemas.js";

export const offerRouter: ExpressRouter = Router();

// Offers render in the catalog home payload consumed by the public home page.
offerRouter.use(revalidatePublicCacheOnMutation(["public-catalog"]));

offerRouter.get("/", listAdminOffersController);

offerRouter.post(
  "/",
  validate({ body: AdminCreateOfferSchema }),
  createAdminOfferController,
);

offerRouter.patch(
  "/:id",
  validate({ params: adminOfferIdParamsSchema, body: AdminUpdateOfferSchema }),
  updateAdminOfferController,
);

offerRouter.delete(
  "/:id",
  validate({ params: adminOfferIdParamsSchema }),
  deleteAdminOfferController,
);
