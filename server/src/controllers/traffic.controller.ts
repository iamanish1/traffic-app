import { RequestHandler } from "express";
import { z } from "zod";

import { trafficService } from "../services/traffic.service";
import { asyncHandler } from "../utils/async-handler";

export const sensorPayloadSchema = z.object({
  intersectionId: z.string().min(1),
  laneId: z.string().min(1),
  vehicleCount: z.number().int().min(0),
  averageSpeedKph: z.number().min(0),
  density: z.number().min(0),
  timestamp: z.coerce.date().default(() => new Date()),
  emergencyDetected: z.boolean().default(false),
  source: z.enum(["sensor", "manual", "simulated"]).default("sensor"),
});

export const historyQuerySchema = z.object({
  intersectionId: z.string().optional(),
  from: z
    .string()
    .datetime()
    .optional()
    .transform((val) => (val ? new Date(val) : undefined)),
  to: z
    .string()
    .datetime()
    .optional()
    .transform((val) => (val ? new Date(val) : undefined)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? Number(val) : undefined))
    .refine((val) => val === undefined || (!Number.isNaN(val) && val > 0), {
      message: "limit must be a positive number",
    }),
});

export const getLiveTrafficController: RequestHandler = asyncHandler(async (_req, res) => {
  const data = await trafficService.getLiveTraffic();
  res.status(200).json({ success: true, data });
});

export const getTrafficHistoryController: RequestHandler = asyncHandler(async (req, res) => {
  const filters = historyQuerySchema.parse(req.query);
  const historyFilters: {
    intersectionId?: string;
    from?: Date;
    to?: Date;
    limit?: number;
  } = {};
  if (filters.intersectionId) {
    historyFilters.intersectionId = filters.intersectionId;
  }
  if (filters.from) {
    historyFilters.from = filters.from;
  }
  if (filters.to) {
    historyFilters.to = filters.to;
  }
  if (typeof filters.limit === "number") {
    historyFilters.limit = filters.limit;
  }
  const data = await trafficService.getTrafficHistory(historyFilters);
  res.status(200).json({ success: true, data });
});

export const ingestSensorController: RequestHandler = asyncHandler(async (req, res) => {
  const payload = sensorPayloadSchema.parse(req.body);
  const result = await trafficService.ingestSensorData(payload);
  res.status(201).json({
    success: true,
    data: {
      id: result.readingId,
      optimization: result.optimization,
    },
  });
});


