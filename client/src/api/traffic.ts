import { httpClient } from "./http";

export interface TrafficReading {
  id: string;
  intersectionId: string;
  laneId: string;
  vehicleCount: number;
  averageSpeedKph: number;
  density: number;
  emergencyDetected: boolean;
  timestamp: string;
}

export const trafficApi = {
  async getLive() {
    const { data } = await httpClient.get("/traffic/live");
    return data.data as TrafficReading[];
  },

  async getHistory(params: { intersectionId?: string; from?: string; to?: string; limit?: number } = {}) {
    const { data } = await httpClient.get("/traffic/history", { params });
    return data.data as TrafficReading[];
  },

  async ingestSensor(payload: {
    intersectionId: string;
    laneId: string;
    vehicleCount: number;
    averageSpeedKph: number;
    density: number;
    emergencyDetected?: boolean;
  }) {
    const { data } = await httpClient.post("/traffic/sensor", payload);
    return data.data;
  },
};


