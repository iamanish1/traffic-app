import dayjs from "dayjs";

import { logger } from "../config/logger";
import { SignalModel } from "../models/signal.model";
import { analyticsService } from "./analytics.service";
import { signalService } from "./signal.service";

let timer: NodeJS.Timeout | undefined;

export const startAnalyticsScheduler = () => {
  if (timer) {
    return;
  }

  logger.info("Starting analytics scheduler");
  timer = setInterval(async () => {
    try {
      const signals = await SignalModel.find().select("intersectionId").lean();
      const intersections = signals.length ? signals.map((signal) => signal.intersectionId) : ["central-hub"];

      await Promise.all(
        intersections.map(async (intersectionId) => {
          const overview = await analyticsService.getTrafficOverview(intersectionId);
          const aiSummary = await signalService.listSignals({ intersectionId });
          const firstSignal = aiSummary[0];
          const aiOptimizedPercentage = firstSignal ? (firstSignal.mode === "auto" ? 90 : 60) : 0;

          await analyticsService.saveSnapshot({
            intersectionId,
            metrics: {
              averageSpeedKph: overview.metrics.averageSpeedKph,
              congestionIndex: Number((overview.metrics.averageDensity / 100).toFixed(2)),
              emergencyEvents: overview.metrics.emergencyEvents,
              optimizedGreenTimePercentage: aiOptimizedPercentage,
              averageWaitTimeSeconds: Math.max(15, 120 - overview.metrics.averageSpeedKph),
            },
            periodStart: dayjs(overview.period.from).toDate(),
            periodEnd: dayjs(overview.period.to).toDate(),
          });
        }),
      );
    } catch (error) {
      logger.error("Failed to generate analytics snapshot", { error });
    }
  }, 5 * 60 * 1000);
};

export const stopAnalyticsScheduler = () => {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
  }
};


