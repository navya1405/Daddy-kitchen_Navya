import { Router, type Router as ExpressRouter } from "express";

import { accountRouter } from "@/modules/account/account.routes.js";
import { adminRouter } from "@/modules/admin/admin.routes.js";
import { catalogRouter } from "@/modules/catalog/catalog.routes.js";
import { checkoutRouter } from "@/modules/checkout/checkout.routes.js";
import { clubRouter } from "@/modules/club/club.routes.js";
import { deliveryRouter } from "@/modules/delivery/delivery.routes.js";
import { healthRouter } from "@/modules/health/health.routes.js";
import { kdsRouter } from "@/modules/kds/kds.routes.js";
import { ordersRouter } from "@/modules/orders/orders.routes.js";
import { paymentRouter } from "@/modules/payment/payment.routes.js";
import { preorderRouter } from "@/modules/preorder/preorder.routes.js";
import { superAdminRouter } from "@/modules/superadmin/superadmin.routes.js";
import { exampleRouter } from "@/modules/example/example.routes.js";
import { feedbackRouter } from "@/modules/feedback/feedback.routes.js";
import { serviceabilityRouter } from "@/modules/serviceability/serviceability.routes.js";
import { metadataRouter } from "./modules/metadata/metadata.routes";

export const apiRouter: ExpressRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use("/account", accountRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/catalog", catalogRouter);
apiRouter.use("/checkout", checkoutRouter);
apiRouter.use("/club", clubRouter);
apiRouter.use("/delivery", deliveryRouter);
apiRouter.use("/kds", kdsRouter);
apiRouter.use("/superadmin", superAdminRouter);
apiRouter.use("/example", exampleRouter);
apiRouter.use("/feedback", feedbackRouter);
apiRouter.use("/metadata", metadataRouter);
apiRouter.use("/orders", ordersRouter);
apiRouter.use("/payment", paymentRouter);
apiRouter.use("/preorder", preorderRouter);
apiRouter.use("/serviceability", serviceabilityRouter);
