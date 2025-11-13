import { EventEmitter } from "node:events";

import { appConfig } from "../config/env";
import { logger } from "../config/logger";
import { SignalModel } from "../models/signal.model";
import { trafficOptimizer, OptimizationResult } from "./optimizer";

export const AI_CHANNELS = {
  SIGNAL_UPDATE: "ai:signal-update",
} as const;

class AIEngine extends EventEmitter {
  private timer: NodeJS.Timeout | null = null;

  start() {
    if (this.timer) {
      return;
    }

    logger.info("Starting AI engine loop", {
      interval: appConfig.ai.refreshIntervalMs,
    });

    this.timer = setInterval(async () => {
      await this.evaluateSignals();
    }, appConfig.ai.refreshIntervalMs);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async handleSensorOptimization(result: OptimizationResult) {
    this.emit(AI_CHANNELS.SIGNAL_UPDATE, result);
  }

  private async evaluateSignals() {
    const signals = await SignalModel.find().lean();
    await Promise.all(
      signals.map(async (signal) => {
        const stats = trafficOptimizer.getCurrentStats(signal.intersectionId);
        if (!stats) {
          return;
        }

        const recommendation: OptimizationResult = trafficOptimizer.generateRecommendation(
          signal.intersectionId,
          stats,
        );

        this.emit(AI_CHANNELS.SIGNAL_UPDATE, recommendation);
      }),
    );
  }
}

export const aiEngine = new AIEngine();


