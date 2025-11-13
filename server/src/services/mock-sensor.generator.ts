import dayjs from "dayjs";

import { appConfig } from "../config/env";
import { logger } from "../config/logger";
import { trafficService } from "./traffic.service";

const INTERSECTIONS = ["central-hub", "east-cross", "west-end", "north-gate", "south-loop"] as const;
const LANES = ["northbound", "southbound", "eastbound", "westbound"] as const;

const pickRandom = <T>(items: readonly T[]): T => {
  const index = Math.floor(Math.random() * items.length);
  return items[index]!;
};

let timer: NodeJS.Timeout | undefined;

export const startMockSensorStream = () => {
  if (appConfig.isProduction || timer) {
    return;
  }

  logger.info("Starting mock sensor data stream for local development");
  timer = setInterval(async () => {
    const intersectionId = pickRandom(INTERSECTIONS);
    const laneId = pickRandom(LANES);
    const vehicleCount = Math.floor(Math.random() * 80);
    const density = Math.min(100, Math.round(vehicleCount * (Math.random() + 0.5)));
    const emergencyDetected = Math.random() < 0.05;

    await trafficService.ingestSensorData({
      intersectionId,
      laneId,
      vehicleCount,
      averageSpeedKph: Math.max(5, 80 - density * 0.3),
      density,
      timestamp: dayjs().toDate(),
      emergencyDetected,
      source: "simulated",
    });
  }, 4000);
};

export const stopMockSensorStream = () => {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
    logger.info("Stopped mock sensor stream");
  }
};


