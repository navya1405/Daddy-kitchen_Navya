import { Router, type Router as ExpressRouter } from "express";

import { accountRouter } from "@/modules/account/account.routes.js";
import { adminRouter } from "@/modules/admin/admin.routes.js";
import { catalogRouter } from "@/modules/catalog/catalog.routes.js";
import { healthRouter } from "@/modules/health/health.routes.js";
import { superAdminRouter } from "@/modules/superadmin/superadmin.routes.js";
import { exampleRouter } from "@/modules/example/example.routes.js";
import { serviceabilityRouter } from "@/modules/serviceability/serviceability.routes.js";
import { metadataRouter } from "./modules/metadata/metadata.routes";

export const apiRouter: ExpressRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use("/account", accountRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/catalog", catalogRouter);
apiRouter.use("/superadmin", superAdminRouter);
apiRouter.use("/example", exampleRouter);
apiRouter.use("/metadata", metadataRouter);
apiRouter.use("/serviceability", serviceabilityRouter);
