import { Router } from "express";

import {
  getLiveTrafficController,
  getTrafficHistoryController,
  historyQuerySchema,
  ingestSensorController,
  sensorPayloadSchema,
} from "../../controllers/traffic.controller";
import { authenticate, authorize } from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validate-request";

export const trafficRouter = Router();

trafficRouter.use(authenticate, authorize("admin", "operator"));

trafficRouter.get("/live", getLiveTrafficController);
trafficRouter.get("/history", validateRequest(historyQuerySchema, "query"), getTrafficHistoryController);
trafficRouter.post("/sensor", validateRequest(sensorPayloadSchema), ingestSensorController);



