import crypto from "crypto";
import { Server, Socket } from "socket.io";
import {
  ChallengeMode,
  ClientToServerEvents,
  DEFAULT_MATCH_RULES,
  DuelParticipantState,
  MatchStateSnapshot,
  PlayerPublicProfile,
  ServerToClientEvents,
} from "@repduel/shared";
import { verifyToken } from "../lib/jwt";
import { prisma } from "../lib/prisma";
import { persistMatchCompletion } from "../services/match-persistence";
import { RepValidationState, validateRepSubmission } from "../services/rep-validator";

interface QueuedPlayer {
  userId: string;
  socketId: string;
  queueDbId: string;
  mode: ChallengeMode;
  durationSeconds: number;
  profile: PlayerPublicProfile;
  joinedAt: number;
}

interface ActiveRoom {
  matchId: string;
  mode: ChallengeMode;
  status: "WAITING" | "COUNTDOWN" | "ACTIVE" | "COMPLETED" | "CANCELLED" | "FORFEITED";
  durationSeconds: number;
  countdownRemaining: number;
  timeRemaining: number;
  matchStartTimestampMs: number;
  participants: Map<string, DuelParticipantState>;
  repValidation: Map<string, RepValidationState>;
  socketIds: Map<string, string>;
  disconnectTimers: Map<string, NodeJS.Timeout>;
  countdownTimer?: NodeJS.Timeout;
  matchTimer?: NodeJS.Timeout;
  rematchRequests: Set<string>;
}

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;

export class DuelEngine {
  private io: TypedServer;
  private queue: QueuedPlayer[] = [];
  private rooms = new Map<string, ActiveRoom>();
  private userToMatch = new Map<string, string>();
  private userToSocket = new Map<string, string>();

  constructor(io: TypedServer) {
    this.io = io;
    this.setupMiddleware();
    this.setupListeners();
  }

  private setupMiddleware(): void {
    this.io.use((socket, next) => {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) {
        return next(new Error("Authentication token required"));
      }
      try {
        const decoded = verifyToken(token);
        socket.data.userId = decoded.userId;
        socket.data.email = decoded.email;
        next();
      } catch {
        next(new Error("Invalid authentication token"));
      }
    });
  }

  private setupListeners(): void {
    this.io.on("connection", (socket: TypedSocket) => {
      const userId = socket.data.userId as string;
      this.userToSocket.set(userId, socket.id);

      // Rejoin active room if user reconnected
      const existingMatchId = this.userToMatch.get(userId);
      if (existingMatchId) {
        const room = this.rooms.get(existingMatchId);
        if (room && room.status !== "COMPLETED" && room.status !== "CANCELLED" && room.status !== "FORFEITED") {
          this.handleReconnect(room, userId, socket);
        }
      }

      socket.on("queue:join", async (payload) => {
        await this.handleQueueJoin(socket, userId, payload.mode, payload.durationSeconds);
      });

      socket.on("queue:leave", async () => {
        await this.handleQueueLeave(userId, socket);
      });

      socket.on("match:join", ({ matchId }) => {
        const room = this.rooms.get(matchId);
        if (!room || !room.participants.has(userId)) {
          socket.emit("match:error", { message: "Duel room not found or access denied" });
          return;
        }
        room.socketIds.set(userId, socket.id);
        socket.join(matchId);
        socket.emit("match:state", this.toSnapshot(room));
      });

      socket.on("match:ready", ({ matchId, cameraReady }) => {
        const room = this.rooms.get(matchId);
        if (!room) return;
        const p = room.participants.get(userId);
        if (!p) return;

        p.cameraReady = cameraReady;
        p.ready = cameraReady;
        this.io.to(matchId).emit("match:state", this.toSnapshot(room));

        const allReady = Array.from(room.participants.values()).every((part) => part.ready && part.cameraReady);
        if (allReady && room.status === "WAITING") {
          this.startCountdown(room);
        }
      });

      socket.on("match:telemetry", ({ matchId, poseState, confidence, cameraReady }) => {
        const room = this.rooms.get(matchId);
        if (!room) return;
        const p = room.participants.get(userId);
        if (!p) return;

        p.poseState = poseState;
        p.confidence = confidence;
        p.cameraReady = cameraReady;
        this.io.to(matchId).emit("match:state", this.toSnapshot(room));
      });

      socket.on("match:rep", (payload) => {
        const room = this.rooms.get(payload.matchId);
        if (!room || room.status !== "ACTIVE") {
          socket.emit("match:rep_rejected", { matchId: payload.matchId, reason: "Match is not active" });
          return;
        }
        const p = room.participants.get(userId);
        const vState = room.repValidation.get(userId);
        if (!p || !vState) return;

        const now = Date.now();
        const check = validateRepSubmission(payload, vState, now);
        if (!check.valid) {
          p.rejectedReps += 1;
          socket.emit("match:rep_rejected", {
            matchId: payload.matchId,
            reason: check.reason ?? "Invalid repetition",
          });
          this.io.to(room.matchId).emit("match:state", this.toSnapshot(room));
          return;
        }

        vState.acceptedReps += 1;
        vState.lastAcceptedTimestampMs = now;
        p.reps = vState.acceptedReps;
        p.confidence = payload.avgVisibility;

        this.io.to(room.matchId).emit("match:rep_accepted", {
          matchId: room.matchId,
          userId,
          totalReps: p.reps,
        });
        this.io.to(room.matchId).emit("match:state", this.toSnapshot(room));
      });

      socket.on("match:forfeit", async ({ matchId }) => {
        const room = this.rooms.get(matchId);
        if (!room || !room.participants.has(userId)) return;
        if (room.status === "COMPLETED" || room.status === "FORFEITED" || room.status === "CANCELLED") return;

        const opponent = Array.from(room.participants.values()).find((p) => p.userId !== userId);
        await this.finishRoom(room, "FORFEITED", opponent?.userId ?? null, "DISCONNECT_FORFEIT");
      });

      socket.on("webrtc:signal", (signal) => {
        const room = this.rooms.get(signal.matchId);
        if (!room || !room.participants.has(userId)) return;
        const targetSocketId = room.socketIds.get(signal.targetUserId);
        if (!targetSocketId) return;

        this.io.to(targetSocketId).emit("webrtc:signal", {
          ...signal,
          fromUserId: userId,
        });
      });

      socket.on("rematch:request", ({ matchId }) => {
        const room = this.rooms.get(matchId);
        if (!room || !room.participants.has(userId)) return;
        room.rematchRequests.add(userId);
        const requester = room.participants.get(userId);
        const opponent = Array.from(room.participants.values()).find((p) => p.userId !== userId);
        if (opponent) {
          const oppSocket = room.socketIds.get(opponent.userId) ?? this.userToSocket.get(opponent.userId);
          if (oppSocket && requester) {
            this.io.to(oppSocket).emit("rematch:requested", {
              matchId,
              fromUserId: userId,
              fromUsername: requester.username,
            });
          }
        }
      });

      socket.on("rematch:accept", async ({ matchId }) => {
        const room = this.rooms.get(matchId);
        if (!room || !room.participants.has(userId)) return;
        const participants = Array.from(room.participants.values());
        if (participants.length !== 2) return;

        const [p1, p2] = participants;
        const newMatchId = await this.createMatchRoom(
          [
            {
              userId: p1.userId,
              socketId: this.userToSocket.get(p1.userId) ?? "",
              profile: {
                id: p1.userId,
                username: p1.username,
                country: p1.country,
                avatarUrl: p1.avatarUrl,
                elo: 1000,
                rankTitle: "Contender",
                totalMatches: 0,
                wins: 0,
                losses: 0,
                draws: 0,
                totalReps: 0,
              },
            },
            {
              userId: p2.userId,
              socketId: this.userToSocket.get(p2.userId) ?? "",
              profile: {
                id: p2.userId,
                username: p2.username,
                country: p2.country,
                avatarUrl: p2.avatarUrl,
                elo: 1000,
                rankTitle: "Contender",
                totalMatches: 0,
                wins: 0,
                losses: 0,
                draws: 0,
                totalReps: 0,
              },
            },
          ],
          room.mode,
          room.durationSeconds
        );

        for (const p of participants) {
          const sid = this.userToSocket.get(p.userId);
          if (sid) {
            this.io.to(sid).emit("rematch:accepted", { newMatchId });
          }
        }
      });

      socket.on("disconnect", async () => {
        await this.handleQueueLeave(userId, socket, true);

        const matchId = this.userToMatch.get(userId);
        if (!matchId) return;
        const room = this.rooms.get(matchId);
        if (!room) return;
        if (room.status === "COMPLETED" || room.status === "CANCELLED" || room.status === "FORFEITED") return;

        const p = room.participants.get(userId);
        if (!p) return;
        p.connected = false;
        this.io.to(matchId).emit("match:state", this.toSnapshot(room));
        this.io.to(matchId).emit("match:opponent_disconnected", {
          matchId,
          userId,
          graceSeconds: DEFAULT_MATCH_RULES.disconnectGraceSeconds,
        });

        const timer = setTimeout(async () => {
          const current = this.rooms.get(matchId);
          if (!current || current.status === "COMPLETED" || current.status === "FORFEITED") return;
          const part = current.participants.get(userId);
          if (part && !part.connected) {
            const opponent = Array.from(current.participants.values()).find((o) => o.userId !== userId);
            await this.finishRoom(current, "FORFEITED", opponent?.userId ?? null, "DISCONNECT_FORFEIT");
          }
        }, DEFAULT_MATCH_RULES.disconnectGraceSeconds * 1000);

        room.disconnectTimers.set(userId, timer);
      });
    });
  }

  private handleReconnect(room: ActiveRoom, userId: string, socket: TypedSocket): void {
    const existingTimer = room.disconnectTimers.get(userId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      room.disconnectTimers.delete(userId);
    }

    const p = room.participants.get(userId);
    if (p) {
      p.connected = true;
    }
    room.socketIds.set(userId, socket.id);
    socket.join(room.matchId);

    this.io.to(room.matchId).emit("match:opponent_reconnected", {
      matchId: room.matchId,
      userId,
    });
    this.io.to(room.matchId).emit("match:state", this.toSnapshot(room));
  }

  private async handleQueueJoin(
    socket: TypedSocket,
    userId: string,
    mode: ChallengeMode,
    requestedDuration?: number
  ): Promise<void> {
    if (this.queue.some((q) => q.userId === userId)) {
      socket.emit("queue:error", { message: "Already in matchmaking queue" });
      return;
    }

    const durationSeconds =
      requestedDuration && requestedDuration >= 30 && requestedDuration <= 180
        ? requestedDuration
        : DEFAULT_MATCH_RULES.durationSeconds;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        blocksInitiated: { select: { blockedId: true } },
        blocksReceived: { select: { blockerId: true } },
      },
    });

    if (!user?.profile) {
      socket.emit("queue:error", { message: "Complete your profile before entering matchmaking" });
      return;
    }

    const blockedSet = new Set([
      ...user.blocksInitiated.map((b) => b.blockedId),
      ...user.blocksReceived.map((b) => b.blockerId),
    ]);

    const profile: PlayerPublicProfile = {
      id: user.id,
      username: user.profile.username,
      country: user.profile.country,
      avatarUrl: user.profile.avatarUrl,
      elo: user.profile.elo,
      rankTitle: user.profile.rankTitle,
      totalMatches: user.profile.totalMatches,
      wins: user.profile.wins,
      losses: user.profile.losses,
      draws: user.profile.draws,
      totalReps: user.profile.totalReps,
    };

    // Look for compatible opponent in queue
    const opponentIdx = this.queue.findIndex(
      (q) =>
        q.userId !== userId &&
        q.mode === mode &&
        q.durationSeconds === durationSeconds &&
        !blockedSet.has(q.userId)
    );

    if (opponentIdx !== -1) {
      const opponent = this.queue.splice(opponentIdx, 1)[0];

      await prisma.matchmakingQueue.updateMany({
        where: { id: opponent.queueDbId },
        data: { status: "MATCHED" },
      });

      const matchId = await this.createMatchRoom(
        [
          { userId: opponent.userId, socketId: opponent.socketId, profile: opponent.profile },
          { userId, socketId: socket.id, profile },
        ],
        mode,
        durationSeconds
      );

      this.io.to(opponent.socketId).emit("match:found", {
        matchId,
        mode,
        durationSeconds,
        opponent: profile,
        initiatorId: opponent.userId,
      });

      socket.emit("match:found", {
        matchId,
        mode,
        durationSeconds,
        opponent: opponent.profile,
        initiatorId: opponent.userId,
      });
      return;
    }

    const dbEntry = await prisma.matchmakingQueue.create({
      data: {
        userId,
        mode,
        durationSeconds,
        elo: profile.elo,
        status: "SEARCHING",
      },
    });

    this.queue.push({
      userId,
      socketId: socket.id,
      queueDbId: dbEntry.id,
      mode,
      durationSeconds,
      profile,
      joinedAt: Date.now(),
    });

    socket.emit("queue:joined", {
      position: this.queue.length,
      estimatedWaitSeconds: 15,
      mode,
    });
  }

  private async handleQueueLeave(
    userId: string,
    socket: TypedSocket,
    silent = false
  ): Promise<void> {
    const idx = this.queue.findIndex((q) => q.userId === userId);
    if (idx === -1) return;

    const removed = this.queue.splice(idx, 1)[0];
    await prisma.matchmakingQueue.updateMany({
      where: { id: removed.queueDbId },
      data: { status: "CANCELLED" },
    });

    if (!silent) {
      socket.emit("queue:cancelled");
    }
  }

  private async createMatchRoom(
    players: Array<{ userId: string; socketId: string; profile: PlayerPublicProfile }>,
    mode: ChallengeMode,
    durationSeconds: number
  ): Promise<string> {
    const roomCode = crypto.randomBytes(4).toString("hex").toUpperCase();

    const dbMatch = await prisma.match.create({
      data: {
        roomCode,
        mode,
        status: "WAITING",
        durationSeconds,
        participants: {
          create: players.map((p) => ({ userId: p.userId })),
        },
      },
    });

    const participants = new Map<string, DuelParticipantState>();
    const repValidation = new Map<string, RepValidationState>();
    const socketIds = new Map<string, string>();

    for (const p of players) {
      participants.set(p.userId, {
        userId: p.userId,
        username: p.profile.username,
        country: p.profile.country,
        avatarUrl: p.profile.avatarUrl,
        reps: 0,
        rejectedReps: 0,
        ready: false,
        cameraReady: false,
        connected: true,
        poseState: "UP_POSITION",
        confidence: 0,
      });

      repValidation.set(p.userId, {
        acceptedReps: 0,
        lastAcceptedTimestampMs: 0,
        matchStartTimestampMs: 0,
        matchDurationMs: durationSeconds * 1000,
      });

      if (p.socketId) {
        socketIds.set(p.userId, p.socketId);
      }
      this.userToMatch.set(p.userId, dbMatch.id);
    }

    this.rooms.set(dbMatch.id, {
      matchId: dbMatch.id,
      mode,
      status: "WAITING",
      durationSeconds,
      countdownRemaining: DEFAULT_MATCH_RULES.countdownSeconds,
      timeRemaining: durationSeconds,
      matchStartTimestampMs: 0,
      participants,
      repValidation,
      socketIds,
      disconnectTimers: new Map(),
      rematchRequests: new Set(),
    });

    return dbMatch.id;
  }

  private startCountdown(room: ActiveRoom): void {
    room.status = "COUNTDOWN";
    room.countdownRemaining = DEFAULT_MATCH_RULES.countdownSeconds;
    this.io.to(room.matchId).emit("match:state", this.toSnapshot(room));
    this.io.to(room.matchId).emit("match:countdown", {
      matchId: room.matchId,
      secondsRemaining: room.countdownRemaining,
    });

    room.countdownTimer = setInterval(() => {
      room.countdownRemaining -= 1;
      if (room.countdownRemaining <= 0) {
        if (room.countdownTimer) clearInterval(room.countdownTimer);
        this.startMatch(room);
        return;
      }
      this.io.to(room.matchId).emit("match:countdown", {
        matchId: room.matchId,
        secondsRemaining: room.countdownRemaining,
      });
    }, 1000);
  }

  private async startMatch(room: ActiveRoom): Promise<void> {
    room.status = "ACTIVE";
    room.countdownRemaining = 0;
    room.timeRemaining = room.durationSeconds;
    room.matchStartTimestampMs = Date.now();

    for (const vState of room.repValidation.values()) {
      vState.matchStartTimestampMs = room.matchStartTimestampMs;
    }

    await prisma.match.update({
      where: { id: room.matchId },
      data: { status: "ACTIVE", startedAt: new Date() },
    });

    this.io.to(room.matchId).emit("match:state", this.toSnapshot(room));
    this.io.to(room.matchId).emit("match:tick", {
      matchId: room.matchId,
      secondsRemaining: room.timeRemaining,
    });

    room.matchTimer = setInterval(async () => {
      room.timeRemaining -= 1;
      if (room.timeRemaining <= 0) {
        if (room.matchTimer) clearInterval(room.matchTimer);
        await this.finishRoom(room, "COMPLETED", null, "TIME_UP");
        return;
      }
      this.io.to(room.matchId).emit("match:tick", {
        matchId: room.matchId,
        secondsRemaining: room.timeRemaining,
      });
    }, 1000);
  }

  private async finishRoom(
    room: ActiveRoom,
    finalStatus: "COMPLETED" | "FORFEITED",
    forcedWinnerId: string | null,
    endReason: "TIME_UP" | "DISCONNECT_FORFEIT"
  ): Promise<void> {
    if (room.countdownTimer) clearInterval(room.countdownTimer);
    if (room.matchTimer) clearInterval(room.matchTimer);
    for (const timer of room.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    room.disconnectTimers.clear();

    room.status = finalStatus;
    room.timeRemaining = 0;

    const list = Array.from(room.participants.values());
    let winnerId: string | null = forcedWinnerId;
    let isDraw = false;

    if (!winnerId && list.length === 2) {
      if (list[0].reps > list[1].reps) {
        winnerId = list[0].userId;
      } else if (list[1].reps > list[0].reps) {
        winnerId = list[1].userId;
      } else {
        isDraw = true;
      }
    }

    const snapshot: MatchStateSnapshot = {
      ...this.toSnapshot(room),
      winnerId,
      isDraw,
      endReason,
    };

    try {
      await persistMatchCompletion(snapshot);
    } catch (err) {
      console.error("Failed to persist match completion:", err);
    }

    this.io.to(room.matchId).emit("match:completed", snapshot);
    for (const p of list) {
      this.userToMatch.delete(p.userId);
    }
  }

  private toSnapshot(room: ActiveRoom): MatchStateSnapshot {
    return {
      matchId: room.matchId,
      mode: room.mode,
      status: room.status,
      countdownRemaining: room.countdownRemaining,
      timeRemaining: room.timeRemaining,
      durationSeconds: room.durationSeconds,
      participants: Array.from(room.participants.values()),
      winnerId: null,
      isDraw: false,
    };
  }
}
