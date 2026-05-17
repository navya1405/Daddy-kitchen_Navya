import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  createAdminStaffRoleAssignmentController,
  deactivateAdminStaffRoleAssignmentController,
  listAdminStaffRoleAssignmentsController,
  listAdminStaffUsersController,
  updateAdminStaffRoleAssignmentController,
} from "@/modules/admin/staff/staff.controller.js";
import {
  AdminCreateStaffRoleAssignmentSchema,
  AdminUpdateStaffRoleAssignmentSchema,
  staffRoleAssignmentIdParamsSchema,
  staffUsersQuerySchema,
} from "@/modules/admin/staff/staff.schemas.js";

export const staffRouter: ExpressRouter = Router();

/**
 * @openapi
 * /admin/staff/users:
 *   get:
 *     tags: [Admin]
 *     summary: List users available for staff role assignment
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/AdminStaffUserSearchQuery'
 *     responses:
 *       200:
 *         description: Staff user list.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AdminStaffUserListResponse'
 */
staffRouter.get(
  "/users",
  validate({ query: staffUsersQuerySchema }),
  listAdminStaffUsersController,
);

/**
 * @openapi
 * /admin/staff/role-assignments:
 *   get:
 *     tags: [Admin]
 *     summary: List outlet staff role assignments
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Staff role assignments.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AdminStaffRoleAssignmentListResponse'
 */
staffRouter.get("/role-assignments", listAdminStaffRoleAssignmentsController);

/**
 * @openapi
 * /admin/staff/role-assignments:
 *   post:
 *     tags: [Admin]
 *     summary: Assign a staff role for an outlet
 *     security:
 *       - BrowserSession: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminCreateStaffRoleAssignmentInput'
 *     responses:
 *       201:
 *         description: Staff role assignment created or reactivated.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AdminStaffRoleAssignmentResponse'
 */
staffRouter.post(
  "/role-assignments",
  validate({ body: AdminCreateStaffRoleAssignmentSchema }),
  createAdminStaffRoleAssignmentController,
);

/**
 * @openapi
 * /admin/staff/role-assignments/{id}:
 *   patch:
 *     tags: [Admin]
 *     summary: Update a staff role assignment
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/StaffRoleAssignmentIdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminUpdateStaffRoleAssignmentInput'
 *     responses:
 *       200:
 *         description: Staff role assignment updated.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AdminStaffRoleAssignmentResponse'
 */
staffRouter.patch(
  "/role-assignments/:id",
  validate({
    params: staffRoleAssignmentIdParamsSchema,
    body: AdminUpdateStaffRoleAssignmentSchema,
  }),
  updateAdminStaffRoleAssignmentController,
);

/**
 * @openapi
 * /admin/staff/role-assignments/{id}:
 *   delete:
 *     tags: [Admin]
 *     summary: Deactivate a staff role assignment
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/StaffRoleAssignmentIdParam'
 *     responses:
 *       200:
 *         description: Staff role assignment deactivated.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessFlagResponse'
 */
staffRouter.delete(
  "/role-assignments/:id",
  validate({ params: staffRoleAssignmentIdParamsSchema }),
  deactivateAdminStaffRoleAssignmentController,
);
