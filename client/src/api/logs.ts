import { httpClient } from "./http";

export interface EventLog {
  id: string;
  category: "signal" | "emergency" | "ai" | "operator" | "sensor";
  severity: "info" | "warning" | "critical";
  message: string;
  intersectionId?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export const logsApi = {
  async getAll(limit = 50) {
    const { data } = await httpClient.get("/logs", { params: { limit } });
    return data.data as EventLog[];
  },

  async getEmergency(limit = 50) {
    const { data } = await httpClient.get("/logs/emergency", { params: { limit } });
    return data.data as EventLog[];
  },

  async getSignal(limit = 50) {
    const { data } = await httpClient.get("/logs/signals", { params: { limit } });
    return data.data as EventLog[];
  },
};


