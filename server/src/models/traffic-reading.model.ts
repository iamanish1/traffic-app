import mongoose, { Document, Schema } from "mongoose";

export interface SensorPayload {
  intersectionId: string;
  laneId: string;
  vehicleCount: number;
  averageSpeedKph: number;
  density: number;
  timestamp: Date;
  emergencyDetected: boolean;
  source: "sensor" | "manual" | "simulated";
}

export interface TrafficReadingDocument extends Document, SensorPayload {}

const trafficReadingSchema = new Schema<TrafficReadingDocument>(
  {
    intersectionId: { type: String, required: true, index: true },
    laneId: { type: String, required: true },
    vehicleCount: { type: Number, required: true },
    averageSpeedKph: { type: Number, required: true },
    density: { type: Number, required: true },
    timestamp: { type: Date, required: true, default: Date.now },
    emergencyDetected: { type: Boolean, default: false },
    source: { type: String, enum: ["sensor", "manual", "simulated"], default: "sensor" },
  },
  {
    timestamps: true,
  },
);

trafficReadingSchema.index({ intersectionId: 1, timestamp: -1 });

export const TrafficReadingModel = mongoose.model<TrafficReadingDocument>(
  "TrafficReading",
  trafficReadingSchema,
);


