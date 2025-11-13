import mongoose, { Document, Schema } from "mongoose";

export type SignalMode = "auto" | "manual" | "emergency";

export interface SignalPhaseTiming {
  red: number;
  yellow: number;
  green: number;
}

export interface SignalState {
  northSouth: SignalPhaseTiming;
  eastWest: SignalPhaseTiming;
}

export interface SignalDocument extends Document {
  intersectionId: string;
  mode: SignalMode;
  currentPlan: SignalState;
  lastAiRecommendation?: SignalState;
  lastUpdatedBy?: string;
  lastUpdatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const phaseTimingSchema = new Schema<SignalPhaseTiming>(
  {
    red: { type: Number, required: true },
    yellow: { type: Number, required: true },
    green: { type: Number, required: true },
  },
  { _id: false },
);

const signalStateSchema = new Schema<SignalState>(
  {
    northSouth: { type: phaseTimingSchema, required: true },
    eastWest: { type: phaseTimingSchema, required: true },
  },
  { _id: false },
);

const signalSchema = new Schema<SignalDocument>(
  {
    intersectionId: { type: String, required: true, unique: true },
    mode: { type: String, enum: ["auto", "manual", "emergency"], default: "auto" },
    currentPlan: { type: signalStateSchema, required: true },
    lastAiRecommendation: { type: signalStateSchema, required: false },
    lastUpdatedBy: { type: String },
    lastUpdatedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  },
);

export const SignalModel = mongoose.model<SignalDocument>("Signal", signalSchema);


