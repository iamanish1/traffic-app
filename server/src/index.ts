import http from "node:http";

import mongoose from "mongoose";
import { Server as SocketIOServer } from "socket.io";

import { createApp } from "./app";
import { aiEngine, AI_CHANNELS } from "./ai-engine";
import { appConfig } from "./config/env";
import { logger } from "./config/logger";
import { startAnalyticsScheduler, stopAnalyticsScheduler } from "./services/analytics.scheduler";
import { startMockSensorStream, stopMockSensorStream } from "./services/mock-sensor.generator";
import { signalService } from "./services/signal.service";
import { configureSocketServer } from "./socket/server";

const startServer = async () => {
  try {
    await mongoose.connect(appConfig.mongoUri);
    logger.info("✅ MongoDB connection established");
  } catch (error) {
    logger.error("❌ Failed to connect to MongoDB", { error });
    process.exit(1);
  }

  const app = createApp();
  const server = http.createServer(app);

  const io = new SocketIOServer(server, {
    cors: {
      origin: appConfig.clientUrl,
      methods: ["GET", "POST"],
      credentials: true,
    },
    path: appConfig.socketPath,
  });

  configureSocketServer(io);

  aiEngine.on(AI_CHANNELS.SIGNAL_UPDATE, async (payload) => {
    await signalService.handleAiRecommendation(payload);
  });
  aiEngine.start();
  startAnalyticsScheduler();
  startMockSensorStream();

  server.listen(appConfig.port, () => {
    logger.info(`🚀 Server running on port ${appConfig.port}`);
  });

  const handleShutdown = () => {
    logger.warn("Received shutdown signal, closing gracefully...");
    aiEngine.stop();
    stopAnalyticsScheduler();
    stopMockSensorStream();
    io.close();
    server.close(() => {
      mongoose.connection
        .close()
        .then(() => {
          logger.info("MongoDB connection closed");
          process.exit(0);
        })
        .catch((err) => {
          logger.error("Error closing MongoDB connection", { err });
          process.exit(1);
        });
    });
  };

  process.on("SIGINT", handleShutdown);
  process.on("SIGTERM", handleShutdown);
};

void startServer();


