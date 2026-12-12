import http from "http";
import { Server } from "socket.io";
import { ClientToServerEvents, ServerToClientEvents } from "@repduel/shared";
import { createApp } from "./app";
import { env } from "./config/env";
import { DuelEngine } from "./socket/duel-engine";

const app = createApp();
const httpServer = http.createServer(app);

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: env.CORS_ORIGIN.split(",").map((s) => s.trim()),
    credentials: true,
  },
});

new DuelEngine(io);

httpServer.listen(env.PORT, () => {
  console.log(`[REPDUEL Server] Listening on http://localhost:${env.PORT}`);
});
