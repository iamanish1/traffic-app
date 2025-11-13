import { ErrorRequestHandler } from "express";

import { logger } from "../config/logger";
import { HttpError } from "../utils/http-error";

interface ApiError extends Error {
  statusCode?: number;
  details?: unknown;
}

export const errorHandler: ErrorRequestHandler = (err: ApiError, _req, res, _next) => {
  const status =
    err instanceof HttpError ? err.statusCode : (err.statusCode ?? (err.name === "ValidationError" ? 400 : 500));
  const message = err.message ?? "Internal server error";

  logger.error("Request failed", {
    message: err.message,
    stack: err.stack,
    details: err.details,
    status,
  });

  res.status(status).json({
    success: false,
    message,
    ...(err.details ? { details: err.details } : {}),
  });
};


