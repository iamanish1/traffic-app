import { Server as SocketIOServer } from "socket.io";

let ioInstance: SocketIOServer | null = null;

export const setSocketServer = (io: SocketIOServer) => {
  ioInstance = io;
};

export const getSocketServer = () => {
  if (!ioInstance) {
    throw new Error("Socket.IO server has not been initialized");
  }
  return ioInstance;
};


