import { httpClient } from "./http";

export interface TrafficOverview {
  period: {
    from: string;
    to: string;
  };
  metrics: {
    averageVehicleCount: number;
    averageSpeedKph: number;
    averageDensity: number;
    emergencyEvents: number;
  };
}

export interface CongestionPattern {
  dayOfWeek: number;
  hour: number;
  averageDensity: number;
  averageVehicleCount: number;
}

export interface EmergencyAnalytics {
  totalEmergencyEvents: number;
  averageResponseMinutes: number;
  recentEvents: Array<{
    id: string;
    intersectionId?: string;
    message: string;
    occurredAt: string;
    responseTimeMinutes: number | null;
  }>;
}

export interface AnalyticsSnapshot {
  id: string;
  intersectionId?: string;
  periodStart: string;
  periodEnd: string;
  metrics: {
    averageSpeedKph: number;
    congestionIndex: number;
    emergencyEvents: number;
    optimizedGreenTimePercentage: number;
    averageWaitTimeSeconds: number;
  };
}

export const analyticsApi = {
  async getTraffic(intersectionId?: string) {
    const { data } = await httpClient.get("/analytics/traffic", {
      params: { intersectionId },
    });
    return data.data as TrafficOverview;
  },

  async getPatterns(intersectionId?: string) {
    const { data } = await httpClient.get("/analytics/patterns", {
      params: { intersectionId },
    });
    return data.data as CongestionPattern[];
  },

  async getEmergency(intersectionId?: string) {
    const { data } = await httpClient.get("/analytics/emergency", {
      params: { intersectionId },
    });
    return data.data as EmergencyAnalytics;
  },

  async getSnapshots(intersectionId?: string) {
    const { data } = await httpClient.get("/analytics/snapshots", {
      params: { intersectionId },
    });
    return data.data as AnalyticsSnapshot[];
  },
};


