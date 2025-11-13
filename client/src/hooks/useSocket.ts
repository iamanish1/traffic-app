import { useEffect } from "react";

import { connectSocket } from "../api/socket";

interface SocketHandler {
  event: string;
  handler: (...args: any[]) => void;
}

export const useSocket = (handlers: SocketHandler[], dependencies: unknown[] = []) => {
  useEffect(() => {
    const socket = connectSocket();

    handlers.forEach(({ event, handler }) => {
      socket.on(event, handler);
    });

    return () => {
      handlers.forEach(({ event, handler }) => {
        socket.off(event, handler);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
};


