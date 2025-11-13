import { RequestHandler } from "express";
import { z } from "zod";

import { LogCategory } from "../models/event-log.model";
import { logService } from "../services/log.service";
import { asyncHandler } from "../utils/async-handler";

const logsQuerySchema = z.object({
  category: z.enum(["signal", "emergency", "ai", "operator", "sensor"]).optional(),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? Number(val) : undefined))
    .refine((val) => val === undefined || (!Number.isNaN(val) && val > 0), {
      message: "limit must be a positive number",
    }),
});

export const getLogsController: RequestHandler = asyncHandler(async (req, res) => {
  const { category, limit } = logsQuerySchema.parse(req.query);
  const filters: { category?: LogCategory; limit?: number } = {};
  if (category) {
    filters.category = category;
  }
  if (typeof limit === "number") {
    filters.limit = limit;
  }
  const data = await logService.getLogs(filters);
  res.status(200).json({ success: true, data });
});

export const createCategoryLogsController = (category: LogCategory): RequestHandler =>
  asyncHandler(async (req, res) => {
    const { limit } = logsQuerySchema.parse({ ...req.query, category });
    const filters: { category?: LogCategory; limit?: number } = { category };
    if (typeof limit === "number") {
      filters.limit = limit;
    }
    const data = await logService.getLogs(filters);
    res.status(200).json({ success: true, data });
  });



