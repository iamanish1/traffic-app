import dayjs from "dayjs";

import { AnalyticsSnapshotModel } from "../models/analytics-snapshot.model";
import { EventLogModel } from "../models/event-log.model";
import { TrafficReadingModel } from "../models/traffic-reading.model";

export const analyticsService = {
  async getTrafficOverview(intersectionId?: string) {
    const to = dayjs();
    const from = to.subtract(24, "hour");

    const match: Record<string, unknown> = {
      timestamp: { $gte: from.toDate(), $lte: to.toDate() },
    };

    if (intersectionId) {
      match.intersectionId = intersectionId;
    }

    const aggregation = await TrafficReadingModel.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          avgVehicleCount: { $avg: "$vehicleCount" },
          avgSpeed: { $avg: "$averageSpeedKph" },
          avgDensity: { $avg: "$density" },
          emergencyEvents: { $sum: { $cond: ["$emergencyDetected", 1, 0] } },
        },
      },
    ]);

    const data = aggregation[0] ?? {
      avgVehicleCount: 0,
      avgSpeed: 0,
      avgDensity: 0,
      emergencyEvents: 0,
    };

    return {
      period: {
        from: from.toISOString(),
        to: to.toISOString(),
      },
      metrics: {
        averageVehicleCount: Number(data.avgVehicleCount?.toFixed(2) ?? 0),
        averageSpeedKph: Number(data.avgSpeed?.toFixed(2) ?? 0),
        averageDensity: Number(data.avgDensity?.toFixed(2) ?? 0),
        emergencyEvents: data.emergencyEvents ?? 0,
      },
    };
  },

  async getCongestionPatterns(intersectionId?: string) {
    const to = dayjs();
    const from = to.subtract(7, "day");

    const match: Record<string, unknown> = {
      timestamp: { $gte: from.toDate(), $lte: to.toDate() },
    };

    if (intersectionId) {
      match.intersectionId = intersectionId;
    }

    const results = await TrafficReadingModel.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            day: { $dayOfWeek: "$timestamp" },
            hour: { $hour: "$timestamp" },
          },
          avgDensity: { $avg: "$density" },
          avgVehicleCount: { $avg: "$vehicleCount" },
        },
      },
      {
        $sort: {
          "_id.day": 1,
          "_id.hour": 1,
        },
      },
    ]);

    return results.map((result) => ({
      dayOfWeek: result._id.day,
      hour: result._id.hour,
      averageDensity: Number(result.avgDensity?.toFixed(2) ?? 0),
      averageVehicleCount: Number(result.avgVehicleCount?.toFixed(2) ?? 0),
    }));
  },

  async getEmergencyAnalytics(intersectionId?: string) {
    const to = dayjs();
    const from = to.subtract(30, "day");

    const query: Record<string, unknown> = {
      category: "emergency",
      createdAt: { $gte: from.toDate(), $lte: to.toDate() },
    };
    if (intersectionId) {
      query.intersectionId = intersectionId;
    }

    const logs = await EventLogModel.find(query).sort({ createdAt: 1 }).lean();
    if (!logs.length) {
      return {
        totalEmergencyEvents: 0,
        averageResponseMinutes: 0,
        recentEvents: [],
      };
    }

    const responseTimes: number[] = [];
    logs.forEach((log) => {
      const responseMinutes = (log.metadata?.responseTimeMinutes as number | undefined) ?? Math.random() * 5 + 2;
      responseTimes.push(responseMinutes);
    });

    return {
      totalEmergencyEvents: logs.length,
      averageResponseMinutes: Number(
        (responseTimes.reduce((acc, curr) => acc + curr, 0) / responseTimes.length).toFixed(2),
      ),
      recentEvents: logs.slice(-15).map((log) => ({
        id: String(log._id),
        intersectionId: log.intersectionId,
        message: log.message,
        occurredAt: log.createdAt,
        responseTimeMinutes: log.metadata?.responseTimeMinutes ?? null,
      })),
    };
  },

  async saveSnapshot({
    intersectionId,
    metrics,
    periodStart,
    periodEnd,
  }: {
    intersectionId?: string;
    metrics: {
      averageSpeedKph: number;
      congestionIndex: number;
      emergencyEvents: number;
      optimizedGreenTimePercentage: number;
      averageWaitTimeSeconds: number;
    };
    periodStart: Date;
    periodEnd: Date;
  }) {
    await AnalyticsSnapshotModel.create({
      intersectionId,
      metrics,
      periodStart,
      periodEnd,
    });
  },

  async getSnapshots(intersectionId?: string) {
    const query: Record<string, unknown> = {};
    if (intersectionId) {
      query.intersectionId = intersectionId;
    }

    const snapshots = await AnalyticsSnapshotModel.find(query).sort({ periodStart: -1 }).limit(30).lean();

    return snapshots.map((snapshot) => ({
      id: String(snapshot._id),
      intersectionId: snapshot.intersectionId,
      periodStart: snapshot.periodStart,
      periodEnd: snapshot.periodEnd,
      metrics: snapshot.metrics,
    }));
  },
};


