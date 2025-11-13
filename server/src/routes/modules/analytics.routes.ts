import { Router } from "express";

import {
  getEmergencyAnalyticsController,
  getPatternAnalyticsController,
  getSnapshotsController,
  getTrafficAnalyticsController,
} from "../../controllers/analytics.controller";
import { authenticate, authorize } from "../../middlewares/auth.middleware";

export const analyticsRouter = Router();

analyticsRouter.use(authenticate, authorize("admin", "operator"));

analyticsRouter.get("/traffic", getTrafficAnalyticsController);
analyticsRouter.get("/patterns", getPatternAnalyticsController);
analyticsRouter.get("/emergency", getEmergencyAnalyticsController);
analyticsRouter.get("/snapshots", getSnapshotsController);



