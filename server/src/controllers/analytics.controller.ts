import { RequestHandler } from "express";
import { z } from "zod";

import { analyticsService } from "../services/analytics.service";
import { asyncHandler } from "../utils/async-handler";

const analyticsQuerySchema = z.object({
  intersectionId: z.string().optional(),
});

export const getTrafficAnalyticsController: RequestHandler = asyncHandler(async (req, res) => {
  const { intersectionId } = analyticsQuerySchema.parse(req.query);
  const data = await analyticsService.getTrafficOverview(intersectionId);
  res.status(200).json({ success: true, data });
});

export const getPatternAnalyticsController: RequestHandler = asyncHandler(async (req, res) => {
  const { intersectionId } = analyticsQuerySchema.parse(req.query);
  const data = await analyticsService.getCongestionPatterns(intersectionId);
  res.status(200).json({ success: true, data });
});

export const getEmergencyAnalyticsController: RequestHandler = asyncHandler(async (req, res) => {
  const { intersectionId } = analyticsQuerySchema.parse(req.query);
  const data = await analyticsService.getEmergencyAnalytics(intersectionId);
  res.status(200).json({ success: true, data });
});

export const getSnapshotsController: RequestHandler = asyncHandler(async (req, res) => {
  const { intersectionId } = analyticsQuerySchema.parse(req.query);
  const data = await analyticsService.getSnapshots(intersectionId);
  res.status(200).json({ success: true, data });
});


