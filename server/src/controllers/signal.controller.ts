import { RequestHandler } from "express";
import { z } from "zod";

import { signalService } from "../services/signal.service";
import type { UpdateSignalInput } from "../services/signal.service";
import { asyncHandler } from "../utils/async-handler";

const phaseSchema = z.object({
  red: z.number().int().positive(),
  yellow: z.number().int().positive(),
  green: z.number().int().positive(),
});

const signalPlanSchema = z.object({
  intersectionId: z.string().min(1),
  plan: z.object({
    northSouth: phaseSchema,
    eastWest: phaseSchema,
  }),
  mode: z.enum(["auto", "manual", "emergency"]).optional(),
  reason: z.string().optional(),
});

const emergencySchema = z.object({
  intersectionId: z.string().min(1),
  plan: z
    .object({
      northSouth: phaseSchema,
      eastWest: phaseSchema,
    })
    .default({
      northSouth: { red: 10, yellow: 3, green: 60 },
      eastWest: { red: 60, yellow: 3, green: 10 },
    }),
});

export const getSignalsController: RequestHandler = asyncHandler(async (_req, res) => {
  const data = await signalService.listSignals();
  res.status(200).json({ success: true, data });
});

export const updateSignalController: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = signalPlanSchema.parse(req.body);
  const updateInput: UpdateSignalInput = {
    intersectionId: parsed.intersectionId,
    plan: parsed.plan,
    updatedBy: req.user?.name ?? "System",
  };
  if (parsed.mode) {
    updateInput.mode = parsed.mode;
  }
  if (parsed.reason) {
    updateInput.reason = parsed.reason;
  }
  const updated = await signalService.updateSignal(updateInput);

  res.status(200).json({
    success: true,
    data: {
      id: updated.id,
      intersectionId: updated.intersectionId,
      mode: updated.mode,
      currentPlan: updated.currentPlan,
      lastAiRecommendation: updated.lastAiRecommendation,
    },
  });
});

export const overrideSignalController: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = signalPlanSchema.parse(req.body);
  const overrideInput: UpdateSignalInput = {
    intersectionId: parsed.intersectionId,
    plan: parsed.plan,
    updatedBy: req.user?.name ?? "Operator",
  };
  if (parsed.reason) {
    overrideInput.reason = parsed.reason;
  }
  const updated = await signalService.setManualOverride(overrideInput);

  res.status(200).json({
    success: true,
    data: {
      id: updated.id,
      intersectionId: updated.intersectionId,
      mode: updated.mode,
      currentPlan: updated.currentPlan,
      lastAiRecommendation: updated.lastAiRecommendation,
    },
  });
});

export const emergencySignalController: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = emergencySchema.parse(req.body);
  const updated = await signalService.triggerEmergency(
    parsed.intersectionId,
    parsed.plan,
    req.user?.name ?? "Emergency",
  );

  res.status(200).json({
    success: true,
    data: {
      id: updated.id,
      intersectionId: updated.intersectionId,
      mode: updated.mode,
      currentPlan: updated.currentPlan,
      lastAiRecommendation: updated.lastAiRecommendation,
    },
  });
});


