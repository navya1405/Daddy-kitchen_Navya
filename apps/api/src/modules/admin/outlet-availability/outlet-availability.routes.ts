import { Router, type Router as ExpressRouter } from "express";
import { revalidatePublicCacheOnMutation } from "@/middleware/revalidate-public.js";
import { validate } from "@/middleware/validate.js";
import {
  getAdminOutletAvailabilityController,
  updateAdminOutletAvailabilityController,
} from "./outlet-availability.controller.js";
import { AdminUpdateOutletAvailabilitySchema } from "./outlet-availability.schemas.js";

export const adminOutletAvailabilityRouter: ExpressRouter = Router();
adminOutletAvailabilityRouter.use(
  revalidatePublicCacheOnMutation(["public-catalog", "public-preorder"]),
);
/** @openapi
 * /admin/outlet-availability:
 *   get:
 *     tags: [Admin]
 *     summary: Get assigned outlet ordering availability
 *     security: [{ BrowserSession: [] }]
 *   patch:
 *     tags: [Admin]
 *     summary: Update assigned outlet schedule or ordering override
 *     security: [{ BrowserSession: [] }]
 */
adminOutletAvailabilityRouter.get("/", getAdminOutletAvailabilityController);
adminOutletAvailabilityRouter.patch(
  "/",
  validate({ body: AdminUpdateOutletAvailabilitySchema }),
  updateAdminOutletAvailabilityController,
);
