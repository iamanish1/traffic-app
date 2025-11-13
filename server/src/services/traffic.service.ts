import dayjs from "dayjs";

import { aiEngine } from "../ai-engine";
import { OptimizationResult, trafficOptimizer } from "../ai-engine/optimizer";
import { logger } from "../config/logger";
import { TrafficReadingModel, SensorPayload } from "../models/traffic-reading.model";
import { SOCKET_EVENTS } from "../socket/events";
import { getSocketServer } from "../socket/registry";
import { logService } from "./log.service";
import { signalService } from "./signal.service";

interface TrafficHistoryFilters {
  intersectionId?: string;
  from?: Date;
  to?: Date;
  limit?: number;
}

export const trafficService = {
  async ingestSensorData(payload: SensorPayload) {
    await signalService.ensureSignal(payload.intersectionId);
    const readingDoc = await TrafficReadingModel.create(payload);
    const reading = readingDoc.toObject();
    logger.debug("Stored traffic reading", payload);

    await logService.createLog({
      category: payload.emergencyDetected ? "emergency" : "sensor",
      severity: payload.emergencyDetected ? "critical" : "info",
      message: payload.emergencyDetected
        ? `Emergency vehicle detected at ${payload.intersectionId}`
        : `Sensor data ingested for ${payload.intersectionId}`,
      intersectionId: payload.intersectionId,
      metadata: { ...payload },
    });

    const optimization: OptimizationResult = trafficOptimizer.updateWithSensorData(payload);
    await aiEngine.handleSensorOptimization(optimization);

    try {
      const io = getSocketServer();
      const socketPayload = {
        id: readingDoc.id,
        intersectionId: reading.intersectionId,
        laneId: reading.laneId,
        vehicleCount: reading.vehicleCount,
        averageSpeedKph: reading.averageSpeedKph,
        density: reading.density,
        emergencyDetected: reading.emergencyDetected,
        timestamp: reading.timestamp.toISOString(),
      };
      io.emit(SOCKET_EVENTS.TRAFFIC_UPDATE, socketPayload);
      io.emit(SOCKET_EVENTS.AI_DECISION, optimization);
      if (payload.emergencyDetected) {
        io.emit(SOCKET_EVENTS.EMERGENCY_ALERT, {
          intersectionId: reading.intersectionId,
          laneId: reading.laneId,
          timestamp: reading.timestamp.toISOString(),
          message: `Emergency vehicle detected at ${reading.intersectionId}`,
        });
      }
    } catch {
      // Socket not ready during tests
    }

    return { readingId: readingDoc.id, optimization };
  },

  async getLiveTraffic() {
    const latestReadings = await TrafficReadingModel.aggregate([
      {
        $sort: { timestamp: -1 },
      },
      {
        $group: {
          _id: {
            intersectionId: "$intersectionId",
            laneId: "$laneId",
          },
          doc: { $first: "$$ROOT" },
        },
      },
      {
        $replaceRoot: {
          newRoot: "$doc",
        },
      },
    ]);

    return latestReadings.map((reading) => ({
      id: String(reading._id),
      intersectionId: reading.intersectionId,
      laneId: reading.laneId,
      vehicleCount: reading.vehicleCount,
      averageSpeedKph: reading.averageSpeedKph,
      density: reading.density,
      emergencyDetected: reading.emergencyDetected,
      timestamp: reading.timestamp instanceof Date ? reading.timestamp.toISOString() : reading.timestamp,
    }));
  },

  async getTrafficHistory(filters: TrafficHistoryFilters) {
    const query: Record<string, unknown> = {};
    if (filters.intersectionId) {
      query.intersectionId = filters.intersectionId;
    }
    if (filters.from || filters.to) {
      query.timestamp = {};
      if (filters.from) {
        (query.timestamp as Record<string, unknown>).$gte = filters.from;
      }
      if (filters.to) {
        (query.timestamp as Record<string, unknown>).$lte = filters.to;
      }
    }

    const limit = filters.limit ?? 200;

    const readings = await TrafficReadingModel.find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    return readings.map((reading) => ({
      id: String(reading._id),
      intersectionId: reading.intersectionId,
      laneId: reading.laneId,
      vehicleCount: reading.vehicleCount,
      averageSpeedKph: reading.averageSpeedKph,
      density: reading.density,
      emergencyDetected: reading.emergencyDetected,
      timestamp: reading.timestamp instanceof Date ? reading.timestamp.toISOString() : reading.timestamp,
    }));
  },

  async summarizeTraffic(intersectionId: string) {
    const to = dayjs();
    const from = to.subtract(1, "hour");

    const readings = await this.getTrafficHistory({
      intersectionId,
      from: from.toDate(),
      to: to.toDate(),
      limit: 500,
    });

    if (!readings.length) {
      return null;
    }

    const totals = readings.reduce(
      (acc, reading) => {
        acc.vehicleCount += reading.vehicleCount;
        acc.averageSpeedKph += reading.averageSpeedKph;
        acc.density += reading.density;
        if (reading.emergencyDetected) {
          acc.emergencyEvents += 1;
        }
        return acc;
      },
      { vehicleCount: 0, averageSpeedKph: 0, density: 0, emergencyEvents: 0 },
    );

    return {
      intersectionId,
      averageVehicleCount: Number((totals.vehicleCount / readings.length).toFixed(2)),
      averageSpeedKph: Number((totals.averageSpeedKph / readings.length).toFixed(2)),
      averageDensity: Number((totals.density / readings.length).toFixed(2)),
      emergencyEvents: totals.emergencyEvents,
    };
  },
};


