import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  createSuperAdminAdminUserController,
  deactivateSuperAdminAdminUserController,
  listSuperAdminAdminUsersController,
  updateSuperAdminAdminUserController,
} from "@/modules/superadmin/admin-users/admin-users.controller.js";
import {
  SuperAdminCreateAdminUserSchema,
  SuperAdminUpdateAdminUserSchema,
  superAdminAdminUserIdParamsSchema,
} from "@/modules/superadmin/admin-users/admin-users.schemas.js";

// All routes are country-scoped: the market is resolved from the request
// context by the controllers, so no market query param exists.
export const superAdminAdminUsersRouter: ExpressRouter = Router();

/**
 * @openapi
 * /superadmin/admin-users:
 *   get:
 *     tags: [Superadmin]
 *     summary: List admin users across all outlets in this country
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Admin users with role, assigned outlet, and status.
 */
superAdminAdminUsersRouter.get("/", listSuperAdminAdminUsersController);

/**
 * @openapi
 * /superadmin/admin-users:
 *   post:
 *     tags: [Superadmin]
 *     summary: Add an admin user
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       201:
 *         description: Admin user assignment created.
 */
superAdminAdminUsersRouter.post(
  "/",
  validate({ body: SuperAdminCreateAdminUserSchema }),
  createSuperAdminAdminUserController,
);

/**
 * @openapi
 * /superadmin/admin-users/{id}:
 *   patch:
 *     tags: [Superadmin]
 *     summary: Edit an admin user's role, outlet, or status
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Admin user assignment updated.
 */
superAdminAdminUsersRouter.patch(
  "/:id",
  validate({
    params: superAdminAdminUserIdParamsSchema,
    body: SuperAdminUpdateAdminUserSchema,
  }),
  updateSuperAdminAdminUserController,
);

/**
 * @openapi
 * /superadmin/admin-users/{id}/deactivate:
 *   post:
 *     tags: [Superadmin]
 *     summary: Revoke an admin user's portal access immediately
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Admin user assignment deactivated.
 */
superAdminAdminUsersRouter.post(
  "/:id/deactivate",
  validate({ params: superAdminAdminUserIdParamsSchema }),
  deactivateSuperAdminAdminUserController,
);
