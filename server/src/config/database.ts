import mongoose from "mongoose";

import { appConfig } from "./env";
import { logger } from "./logger";

export const connectDatabase = async () => {
  try {
    await mongoose.connect(appConfig.mongoUri);
    logger.info("MongoDB connected");
  } catch (error) {
    logger.error("Failed to connect to MongoDB", { error });
    throw error;
  }
};

export const disconnectDatabase = async () => {
  await mongoose.disconnect();
};


