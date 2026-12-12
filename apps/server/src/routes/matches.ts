import { Router } from "express";
import { prisma } from "../lib/prisma";
import { AuthenticatedRequest, requireAuth } from "../middleware/auth";

export const matchesRouter = Router();

matchesRouter.get("/recent", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const participations = await prisma.matchParticipant.findMany({
      where: { userId: req.userId },
      orderBy: { joinedAt: "desc" },
      take: 20,
      include: {
        match: {
          include: {
            result: true,
            participants: {
              include: {
                user: {
                  select: {
                    id: true,
                    profile: {
                      select: { username: true, country: true, avatarUrl: true, elo: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    res.json({ matches: participations.map((p) => p.match) });
  } catch (err) {
    console.error("Recent matches error:", err);
    res.status(500).json({ error: "Failed to load match history" });
  }
});

matchesRouter.get("/:matchId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const match = await prisma.match.findUnique({
      where: { id: String(req.params.matchId) },
      include: {
        result: true,
        participants: {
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
        },
      },
    });

    if (!match) {
      res.status(404).json({ error: "Match not found" });
      return;
    }

    res.json({ match });
  } catch (err) {
    console.error("Get match error:", err);
    res.status(500).json({ error: "Failed to load match" });
  }
});
