import { FilterQuery } from "mongoose";

import { OptimizationResult } from "../ai-engine/optimizer";
import { logger } from "../config/logger";
import { SignalDocument, SignalModel, SignalMode, SignalState } from "../models/signal.model";
import { SOCKET_EVENTS } from "../socket/events";
import { getSocketServer } from "../socket/registry";
import { logService } from "./log.service";

export interface UpdateSignalInput {
  intersectionId: string;
  plan: SignalState;
  updatedBy?: string;
  mode?: SignalMode;
  reason?: string;
}

export const signalService = {
  async ensureSignal(intersectionId: string) {
    const existing = await SignalModel.findOne({ intersectionId });
    if (existing) {
      return existing;
    }

    const defaultPlan: SignalState = {
      northSouth: { red: 30, yellow: 5, green: 30 },
      eastWest: { red: 30, yellow: 5, green: 30 },
    };

    return SignalModel.create({
      intersectionId,
      currentPlan: defaultPlan,
      mode: "auto",
    });
  },

  async listSignals(filters: FilterQuery<SignalDocument> = {}) {
    const signals = await SignalModel.find(filters).lean();
    return signals.map((signal) => ({
      id: String(signal._id),
      intersectionId: signal.intersectionId,
      mode: signal.mode,
      currentPlan: signal.currentPlan,
      lastAiRecommendation: signal.lastAiRecommendation,
      lastUpdatedAt: signal.lastUpdatedAt,
      lastUpdatedBy: signal.lastUpdatedBy,
    }));
  },

  async updateSignal(input: UpdateSignalInput) {
    const signal = await this.ensureSignal(input.intersectionId);
    signal.currentPlan = input.plan;
    signal.mode = input.mode ?? signal.mode;
    if (typeof input.updatedBy === "string") {
      signal.lastUpdatedBy = input.updatedBy;
    }
    signal.lastUpdatedAt = new Date();
    await signal.save();

    await logService.createLog({
      category: input.mode === "emergency" ? "emergency" : "signal",
      severity: input.mode === "emergency" ? "critical" : "info",
      message: input.reason ?? `Signal updated (${signal.mode})`,
      intersectionId: signal.intersectionId,
      metadata: {
        plan: input.plan,
        ...(input.updatedBy ? { updatedBy: input.updatedBy } : {}),
        mode: signal.mode,
      },
    });

    emitSignalUpdate(signal);
    return signal;
  },

  async handleAiRecommendation(result: OptimizationResult) {
    const signal = await this.ensureSignal(result.intersectionId);
    signal.lastAiRecommendation = result.recommendedPlan;

    if (result.emergencyActive) {
      signal.mode = "emergency";
    } else if (signal.mode === "emergency") {
      signal.mode = "auto";
    }

    if (signal.mode === "auto") {
      signal.currentPlan = result.recommendedPlan;
      signal.lastUpdatedBy = "AI";
      signal.lastUpdatedAt = new Date();
      await logService.createLog({
        category: "ai",
        severity: "info",
        message: `AI optimized signal at ${signal.intersectionId}`,
        intersectionId: signal.intersectionId,
        metadata: {
          congestionScore: result.congestionScore,
          emergencyActive: result.emergencyActive,
          notes: result.notes,
        },
      });
    } else if (signal.mode === "emergency" && result.emergencyActive) {
      signal.currentPlan = result.recommendedPlan;
      signal.lastUpdatedBy = "AI (Emergency)";
      signal.lastUpdatedAt = new Date();
      await logService.createLog({
        category: "emergency",
        severity: "critical",
        message: `Emergency priority maintained at ${signal.intersectionId}`,
        intersectionId: signal.intersectionId,
        metadata: {
          congestionScore: result.congestionScore,
          notes: result.notes,
        },
      });
    }

    await signal.save();
    emitSignalUpdate(signal, result);
  },

  async setManualOverride(input: UpdateSignalInput) {
    const augmented: UpdateSignalInput = {
      ...input,
      mode: "manual",
    };
    if (!augmented.reason) {
      augmented.reason = "Manual override applied";
    }
    return this.updateSignal(augmented);
  },

  async triggerEmergency(intersectionId: string, plan: SignalState, updatedBy?: string) {
    return this.updateSignal({
      intersectionId,
      plan,
      ...(updatedBy ? { updatedBy } : {}),
      mode: "emergency",
      reason: "Emergency mode activated",
    });
  },

  async resetToAuto(intersectionId: string, updatedBy?: string) {
    const signal = await this.ensureSignal(intersectionId);
    signal.mode = "auto";
    if (typeof updatedBy === "string") {
      signal.lastUpdatedBy = updatedBy;
    }
    signal.lastUpdatedAt = new Date();
    if (signal.lastAiRecommendation) {
      signal.currentPlan = signal.lastAiRecommendation;
    }
    await signal.save();

    await logService.createLog({
      category: "signal",
      severity: "info",
      message: "Signal returned to auto mode",
      intersectionId: intersectionId,
    });

    emitSignalUpdate(signal);
    return signal;
  },
};

const emitSignalUpdate = (signal: SignalDocument, aiResult?: OptimizationResult) => {
  try {
    const io = getSocketServer();
    const payload = {
      id: signal.id,
      intersectionId: signal.intersectionId,
      mode: signal.mode,
      currentPlan: signal.currentPlan,
      lastAiRecommendation: signal.lastAiRecommendation,
      lastUpdatedAt: signal.lastUpdatedAt,
      lastUpdatedBy: signal.lastUpdatedBy,
      aiContext: aiResult
        ? {
            congestionScore: aiResult.congestionScore,
            emergencyActive: aiResult.emergencyActive,
            notes: aiResult.notes,
          }
        : undefined,
    };
    io.emit(SOCKET_EVENTS.SIGNAL_UPDATE, payload);

    if (signal.mode === "emergency" || aiResult?.emergencyActive) {
      io.emit(SOCKET_EVENTS.EMERGENCY_ALERT, {
        intersectionId: signal.intersectionId,
        mode: signal.mode,
        timestamp: new Date().toISOString(),
        congestionScore: aiResult?.congestionScore ?? null,
        notes: aiResult?.notes ?? [],
      });
    }
  } catch (error) {
    logger.debug("Socket emit skipped", { error });
  }
};


