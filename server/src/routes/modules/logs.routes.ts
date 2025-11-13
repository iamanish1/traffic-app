import { Router } from "express";

import { createCategoryLogsController, getLogsController } from "../../controllers/logs.controller";
import { authenticate, authorize } from "../../middlewares/auth.middleware";

export const logsRouter = Router();

logsRouter.use(authenticate, authorize("admin", "operator"));

logsRouter.get("/", getLogsController);
logsRouter.get("/emergency", createCategoryLogsController("emergency"));
logsRouter.get("/signals", createCategoryLogsController("signal"));



