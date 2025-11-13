import { RequestHandler } from "express";

import { logger } from "../config/logger";

export const requestLogger: RequestHandler = (req, _res, next) => {
  const { method, originalUrl } = req;
  logger.info(`Incoming request: ${method} ${originalUrl}`);
  next();
};


