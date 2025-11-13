import { Server as SocketIOServer } from "socket.io";

import { logger } from "../config/logger";
import { verifyJwt } from "../utils/token";
import { setSocketServer } from "./registry";

export const configureSocketServer = (io: SocketIOServer) => {
  setSocketServer(io);

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) {
      logger.warn("Socket connection rejected: missing token");
      return next(new Error("Unauthorized"));
    }

    try {
      const payload = verifyJwt(token);
      socket.data.user = payload;
      socket.data.userRole = payload.role;
      return next();
    } catch (error) {
      logger.warn("Socket connection rejected: invalid token", { error });
      return next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    logger.info(`Socket connected: ${socket.id}`, {
      userId: socket.data.user?.sub,
      role: socket.data.userRole,
    });

    socket.on("disconnect", (reason) => {
      logger.info(`Socket disconnected: ${socket.id}`, { reason });
    });
  });
};

