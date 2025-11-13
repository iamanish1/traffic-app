import { Router } from "express";

import {
  emergencySignalController,
  getSignalsController,
  overrideSignalController,
  updateSignalController,
} from "../../controllers/signal.controller";
import { authenticate, authorize } from "../../middlewares/auth.middleware";

export const signalsRouter = Router();

signalsRouter.use(authenticate, authorize("admin", "operator"));

signalsRouter.get("/", getSignalsController);
signalsRouter.post("/update", authorize("admin"), updateSignalController);
signalsRouter.post("/override", authorize("operator", "admin"), overrideSignalController);
signalsRouter.post("/emergency", authorize("admin", "operator"), emergencySignalController);



