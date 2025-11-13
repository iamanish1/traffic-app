import dayjs from "dayjs";

import { logger } from "../config/logger";
import { SignalState } from "../models/signal.model";
import { SensorPayload } from "../models/traffic-reading.model";

export interface OptimizationResult {
  intersectionId: string;
  recommendedPlan: SignalState;
  congestionScore: number;
  emergencyActive: boolean;
  notes: string[];
}

interface AggregatedStats {
  northSouthCount: number;
  eastWestCount: number;
  emergencyDetected: boolean;
  averageSpeedKph: number;
  density: number;
  timestamp: Date;
}

const DEFAULT_PLAN: SignalState = {
  northSouth: { red: 30, yellow: 5, green: 30 },
  eastWest: { red: 30, yellow: 5, green: 30 },
};

const MAX_GREEN = 90;
const MIN_GREEN = 20;

const getDirection = (laneId: string) => {
  const normalized = laneId.toLowerCase();
  if (normalized.includes("north") || normalized.includes("south")) {
    return "northSouth";
  }
  return "eastWest";
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export class TrafficOptimizer {
  private intersectionStats = new Map<string, AggregatedStats>();

  updateWithSensorData(reading: SensorPayload): OptimizationResult {
    const stats = this.aggregate(reading);
    return this.generateRecommendation(reading.intersectionId, stats);
  }

  getCurrentStats(intersectionId: string) {
    return this.intersectionStats.get(intersectionId);
  }

  generateRecommendation(intersectionId: string, stats: AggregatedStats): OptimizationResult {
    const plan = this.calculatePlan(stats);

    const congestionScore = this.calculateCongestionScore(stats);
    const notes: string[] = [];

    if (stats.emergencyDetected) {
      notes.push("Emergency vehicle detected. Prioritizing clearance.");
    }

    if (congestionScore > 0.7) {
      notes.push("High congestion predicted. Extending dominant direction timing.");
    } else if (congestionScore < 0.3) {
      notes.push("Low congestion detected. Maintaining balanced timing.");
    }

    return {
      intersectionId,
      recommendedPlan: plan,
      congestionScore,
      emergencyActive: stats.emergencyDetected,
      notes,
    };
  }

  private aggregate(reading: SensorPayload): AggregatedStats {
    const existing = this.intersectionStats.get(reading.intersectionId);
    const direction = getDirection(reading.laneId);
    const decay = 0.6;

    const northSouthBase = existing ? existing.northSouthCount * decay : 0;
    const eastWestBase = existing ? existing.eastWestCount * decay : 0;

    const northSouthCount =
      northSouthBase + (direction === "northSouth" ? reading.vehicleCount : 0);
    const eastWestCount = eastWestBase + (direction === "eastWest" ? reading.vehicleCount : 0);

    const averageSpeedKph = existing
      ? (existing.averageSpeedKph * decay + reading.averageSpeedKph) / (decay + 1)
      : reading.averageSpeedKph;
    const density = existing ? (existing.density * decay + reading.density) / (decay + 1) : reading.density;

    const aggregated: AggregatedStats = {
      northSouthCount,
      eastWestCount,
      emergencyDetected: reading.emergencyDetected || existing?.emergencyDetected === true,
      averageSpeedKph,
      density,
      timestamp: reading.timestamp,
    };

    this.intersectionStats.set(reading.intersectionId, aggregated);
    return aggregated;
  }

  private calculatePlan(stats: AggregatedStats): SignalState {
    const total = stats.northSouthCount + stats.eastWestCount || 1;
    const northSouthWeight = stats.northSouthCount / total;
    const eastWestWeight = stats.eastWestCount / total;

    const baseGreen = DEFAULT_PLAN.northSouth.green;

    let northSouthGreen = clamp(Math.round(baseGreen * (0.8 + northSouthWeight)), MIN_GREEN, MAX_GREEN);
    let eastWestGreen = clamp(Math.round(baseGreen * (0.8 + eastWestWeight)), MIN_GREEN, MAX_GREEN);

    const totalGreen = northSouthGreen + eastWestGreen;
    const desiredTotal = DEFAULT_PLAN.northSouth.green + DEFAULT_PLAN.eastWest.green;
    const adjustmentRatio = desiredTotal / totalGreen;

    northSouthGreen = Math.round(northSouthGreen * adjustmentRatio);
    eastWestGreen = Math.round(eastWestGreen * adjustmentRatio);

    if (stats.emergencyDetected) {
      if (stats.northSouthCount >= stats.eastWestCount) {
        northSouthGreen = clamp(northSouthGreen + 20, MIN_GREEN, MAX_GREEN);
        eastWestGreen = clamp(eastWestGreen - 10, MIN_GREEN, MAX_GREEN);
      } else {
        eastWestGreen = clamp(eastWestGreen + 20, MIN_GREEN, MAX_GREEN);
        northSouthGreen = clamp(northSouthGreen - 10, MIN_GREEN, MAX_GREEN);
      }
    }

    const timeOfDay = dayjs(stats.timestamp).hour();
    if (timeOfDay >= 7 && timeOfDay <= 9) {
      northSouthGreen = clamp(Math.round(northSouthGreen * 1.1), MIN_GREEN, MAX_GREEN);
    } else if (timeOfDay >= 17 && timeOfDay <= 19) {
      eastWestGreen = clamp(Math.round(eastWestGreen * 1.1), MIN_GREEN, MAX_GREEN);
    }

    return {
      northSouth: { red: DEFAULT_PLAN.northSouth.red, yellow: DEFAULT_PLAN.northSouth.yellow, green: northSouthGreen },
      eastWest: { red: DEFAULT_PLAN.eastWest.red, yellow: DEFAULT_PLAN.eastWest.yellow, green: eastWestGreen },
    };
  }

  private calculateCongestionScore(stats: AggregatedStats): number {
    const totalDensity = clamp(stats.density / 100, 0, 1);
    const speedFactor = clamp(1 - stats.averageSpeedKph / 80, 0, 1);
    const countFactor = clamp((stats.northSouthCount + stats.eastWestCount) / 200, 0, 1);
    const emergencyPenalty = stats.emergencyDetected ? 0.2 : 0;

    const score = totalDensity * 0.4 + speedFactor * 0.3 + countFactor * 0.3 + emergencyPenalty;
    const bounded = clamp(score, 0, 1);

    logger.debug("Calculated congestion score", {
      northSouthCount: stats.northSouthCount,
      eastWestCount: stats.eastWestCount,
      averageSpeedKph: stats.averageSpeedKph,
      density: stats.density,
      emergencyDetected: stats.emergencyDetected,
      score: bounded,
    });

    return Number(bounded.toFixed(2));
  }
}

export const trafficOptimizer = new TrafficOptimizer();


