import { LeaderboardPeriod } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../lib/prisma";
import { getPeriodKeys } from "../services/match-persistence";

export const leaderboardRouter = Router();

leaderboardRouter.get("/", async (req, res) => {
  const periodParam = String(req.query.period ?? "GLOBAL").toUpperCase();
  const country = req.query.country ? String(req.query.country).toUpperCase() : undefined;
  const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 50)));

  const period: LeaderboardPeriod =
    periodParam === "WEEKLY" || periodParam === "MONTHLY" ? periodParam : "GLOBAL";

  const keys = getPeriodKeys();
  const periodKey =
    period === "WEEKLY"
      ? keys.weeklyKey
      : period === "MONTHLY"
      ? keys.monthlyKey
      : keys.globalKey;

  try {
    const entries = await prisma.leaderboardEntry.findMany({
      where: {
        period,
        periodKey,
        ...(country ? { country } : {}),
      },
      orderBy: [{ elo: "desc" }, { wins: "desc" }, { verifiedReps: "desc" }],
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            profile: {
              select: {
                username: true,
                country: true,
                avatarUrl: true,
                elo: true,
                rankTitle: true,
              },
            },
          },
        },
      },
    });

    // If no period entries exist yet (e.g. fresh DB), fall back to UserProfile global rankings
    if (entries.length === 0 && period === "GLOBAL") {
      const profiles = await prisma.userProfile.findMany({
        where: country ? { country } : undefined,
        orderBy: [{ elo: "desc" }, { wins: "desc" }, { totalReps: "desc" }],
        take: limit,
      });

      const mapped = profiles.map((p, idx) => ({
        rank: idx + 1,
        userId: p.userId,
        username: p.username,
        country: p.country,
        avatarUrl: p.avatarUrl,
        elo: p.elo,
        rankTitle: p.rankTitle,
        wins: p.wins,
        losses: p.losses,
        totalMatches: p.totalMatches,
        winRate: p.totalMatches > 0 ? Math.round((p.wins / p.totalMatches) * 100) : 0,
        verifiedReps: p.totalReps,
      }));

      res.json({ period, periodKey, entries: mapped });
      return;
    }

    const mapped = entries.map((e, idx) => ({
      rank: idx + 1,
      userId: e.userId,
      username: e.user.profile?.username ?? "Unknown",
      country: e.user.profile?.country ?? e.country,
      avatarUrl: e.user.profile?.avatarUrl ?? null,
      elo: e.elo,
      rankTitle: e.user.profile?.rankTitle ?? "Contender",
      wins: e.wins,
      losses: e.losses,
      totalMatches: e.totalMatches,
      winRate: e.totalMatches > 0 ? Math.round((e.wins / e.totalMatches) * 100) : 0,
      verifiedReps: e.verifiedReps,
    }));

    res.json({ period, periodKey, entries: mapped });
  } catch (err) {
    console.error("Leaderboard error:", err);
    res.status(500).json({ error: "Failed to load leaderboard" });
  }
});
