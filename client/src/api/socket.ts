import { io, type Socket } from "socket.io-client";

import { useAuthStore } from "../store/authStore";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:5000";
const SOCKET_PATH = import.meta.env.VITE_SOCKET_PATH ?? "/socket.io";

let socket: Socket | null = null;

export const connectSocket = () => {
  const token = useAuthStore.getState().token;

  if (!socket) {
    socket = io(SOCKET_URL, {
      path: SOCKET_PATH,
      autoConnect: false,
      transports: ["websocket"],
    });
  }

  if (!socket.connected) {
    socket.auth = {
      token,
    };
    socket.connect();
  }

  return socket;
};

export const getSocket = () => {
  if (!socket) {
    return connectSocket();
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket?.connected) {
    socket.disconnect();
  }
};


