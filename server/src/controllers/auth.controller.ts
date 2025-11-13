import { RequestHandler } from "express";
import { z } from "zod";

import { authService } from "../services/auth.service";
import { asyncHandler } from "../utils/async-handler";

export const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["admin", "operator"]),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const registerController: RequestHandler = asyncHandler(async (req, res) => {
  const { name, email, password, role } = registerSchema.parse(req.body);
  const result = await authService.register({ name, email, password, role });
  res.status(201).json({
    success: true,
    data: result,
  });
});

export const loginController: RequestHandler = asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const result = await authService.login({ email, password });
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const meController: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }

  const profile = await authService.getProfile({ _id: req.user._id });
  res.status(200).json({
    success: true,
    data: profile,
  });
});


