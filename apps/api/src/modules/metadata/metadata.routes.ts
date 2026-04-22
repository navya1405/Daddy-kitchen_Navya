import { Router, type Router as ExpressRouter } from "express";
import { getOutletController } from "./metadata.controller";

export const metadataRouter: ExpressRouter = Router();

metadataRouter.get("/outlets", getOutletController);
