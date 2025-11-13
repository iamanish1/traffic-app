import { Router } from "express";

import { authRouter } from "./modules/auth.routes";
import { trafficRouter } from "./modules/traffic.routes";
import { signalsRouter } from "./modules/signals.routes";
import { analyticsRouter } from "./modules/analytics.routes";
import { logsRouter } from "./modules/logs.routes";

export const apiRoutes = Router();

apiRoutes.use("/auth", authRouter);
apiRoutes.use("/traffic", trafficRouter);
apiRoutes.use("/signals", signalsRouter);
apiRoutes.use("/analytics", analyticsRouter);
apiRoutes.use("/logs", logsRouter);


