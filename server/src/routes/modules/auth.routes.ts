import { Router } from "express";

import {
  loginController,
  loginSchema,
  meController,
  registerController,
  registerSchema,
} from "../../controllers/auth.controller";
import { authenticate, authorize } from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validate-request";

export const authRouter = Router();

authRouter.post("/login", validateRequest(loginSchema), loginController);

authRouter.post(
  "/register",
  authenticate,
  authorize("admin"),
  validateRequest(registerSchema),
  registerController,
);

authRouter.get("/me", authenticate, meController);



