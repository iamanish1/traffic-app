import mongoose, { Document, Schema } from "mongoose";

export interface AnalyticsMetrics {
  averageSpeedKph: number;
  congestionIndex: number;
  emergencyEvents: number;
  optimizedGreenTimePercentage: number;
  averageWaitTimeSeconds: number;
}

export interface AnalyticsSnapshotDocument extends Document {
  periodStart: Date;
  periodEnd: Date;
  intersectionId?: string;
  metrics: AnalyticsMetrics;
  createdAt: Date;
}

const analyticsSnapshotSchema = new Schema<AnalyticsSnapshotDocument>(
  {
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    intersectionId: { type: String },
    metrics: {
      averageSpeedKph: { type: Number, required: true },
      congestionIndex: { type: Number, required: true },
      emergencyEvents: { type: Number, required: true },
      optimizedGreenTimePercentage: { type: Number, required: true },
      averageWaitTimeSeconds: { type: Number, required: true },
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

analyticsSnapshotSchema.index({ periodStart: -1 });

export const AnalyticsSnapshotModel = mongoose.model<AnalyticsSnapshotDocument>(
  "AnalyticsSnapshot",
  analyticsSnapshotSchema,
);


