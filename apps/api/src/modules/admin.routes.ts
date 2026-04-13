import { createApiSuccess } from "@repo/shared";
import { Router, type Router as ExpressRouter } from "express";
import { requireAdminAccess } from "../middleware/authz.js";

export const adminRouter: ExpressRouter = Router();

adminRouter.get("/admin/ping",requireAdminAccess, (req, res) => {
  res.json(createApiSuccess({
    message:"Admin route works",
    market:req.context.market.market,
    userId:req.authorization?.user.id
  }));
});