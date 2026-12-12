import { io, Socket } from "socket.io-client";
import { ClientToServerEvents, ServerToClientEvents } from "@repduel/shared";
import { getStoredToken } from "@/lib/api";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";

export type RepDuelSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socketInstance: RepDuelSocket | null = null;

export function getSocket(): RepDuelSocket {
  const token = getStoredToken();
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect: false,
      auth: { token },
      transports: ["websocket", "polling"],
    });
  } else {
    socketInstance.auth = { token };
  }

  if (!socketInstance.connected && token) {
    socketInstance.connect();
  }
  return socketInstance;
}

export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
