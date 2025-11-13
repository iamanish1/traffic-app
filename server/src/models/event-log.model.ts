import mongoose, { Document, Schema } from "mongoose";

export type LogCategory = "signal" | "emergency" | "ai" | "operator" | "sensor";
export type LogSeverity = "info" | "warning" | "critical";

export interface EventLogDocument extends Document {
  category: LogCategory;
  severity: LogSeverity;
  message: string;
  intersectionId?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const eventLogSchema = new Schema<EventLogDocument>(
  {
    category: { type: String, enum: ["signal", "emergency", "ai", "operator", "sensor"], required: true },
    severity: { type: String, enum: ["info", "warning", "critical"], default: "info" },
    message: { type: String, required: true },
    intersectionId: { type: String },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

eventLogSchema.index({ category: 1, createdAt: -1 });
eventLogSchema.index({ intersectionId: 1, createdAt: -1 });

export const EventLogModel = mongoose.model<EventLogDocument>("EventLog", eventLogSchema);


