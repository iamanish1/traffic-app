import { RequestHandler } from "express";
import { ZodSchema } from "zod";

export const validateRequest =
  (schema: ZodSchema, property: "body" | "query" | "params" = "body"): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req[property]);
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        details: result.error.flatten(),
      });
    }

    req[property] = result.data;
    return next();
  };


