import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import { searchAdminUsersController } from "@/modules/admin/users/users.controller.js";
import { AdminUserSearchQuerySchema } from "@/modules/admin/users/users.schemas.js";

export const adminUsersRouter: ExpressRouter = Router();

/**
 * @openapi
 * /admin/users/search:
 *   get:
 *     tags: [Admin Users]
 *     summary: Search registered accounts by email (paginated)
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Paginated matching accounts.
 */
adminUsersRouter.get(
  "/search",
  validate({ query: AdminUserSearchQuerySchema }),
  searchAdminUsersController,
);
