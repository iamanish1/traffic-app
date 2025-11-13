import { httpClient } from "./http";

export interface SignalPhaseTiming {
  red: number;
  yellow: number;
  green: number;
}

export interface SignalPlan {
  northSouth: SignalPhaseTiming;
  eastWest: SignalPhaseTiming;
}

export interface Signal {
  id: string;
  intersectionId: string;
  mode: "auto" | "manual" | "emergency";
  currentPlan: SignalPlan;
  lastAiRecommendation?: SignalPlan;
  lastUpdatedAt: string;
  lastUpdatedBy?: string;
}

export const signalsApi = {
  async getSignals() {
    const { data } = await httpClient.get("/signals");
    return data.data as Signal[];
  },

  async updateSignal(payload: {
    intersectionId: string;
    plan: SignalPlan;
    mode?: "auto" | "manual" | "emergency";
    reason?: string;
  }) {
    const { data } = await httpClient.post("/signals/update", payload);
    return data.data as Signal;
  },

  async overrideSignal(payload: {
    intersectionId: string;
    plan: SignalPlan;
    reason?: string;
  }) {
    const { data } = await httpClient.post("/signals/override", payload);
    return data.data as Signal;
  },

  async triggerEmergency(payload: { intersectionId: string; plan: SignalPlan }) {
    const { data } = await httpClient.post("/signals/emergency", payload);
    return data.data as Signal;
  },
};


