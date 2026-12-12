import { Router } from "express";
import { ReportUserSchema, UpdateProfileSchema, UpdateSettingsSchema } from "@repduel/shared";
import { prisma } from "../lib/prisma";
import { AuthenticatedRequest, requireAuth } from "../middleware/auth";

export const usersRouter = Router();

usersRouter.put("/profile", requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = UpdateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid profile data" });
    return;
  }

  try {
    if (parsed.data.username) {
      const existing = await prisma.userProfile.findFirst({
        where: {
          username: parsed.data.username,
          NOT: { userId: req.userId },
        },
      });
      if (existing) {
        res.status(409).json({ error: "Username is already taken" });
        return;
      }
    }

    const updated = await prisma.userProfile.update({
      where: { userId: req.userId },
      data: parsed.data,
    });
    res.json({ profile: updated });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

usersRouter.put("/settings", requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = UpdateSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid settings data" });
    return;
  }

  try {
    const settings = await prisma.userSettings.upsert({
      where: { userId: req.userId! },
      update: parsed.data,
      create: {
        userId: req.userId!,
        ...parsed.data,
      },
    });
    res.json({ settings });
  } catch (err) {
    console.error("Update settings error:", err);
    res.status(500).json({ error: "Failed to update settings" });
  }
});

usersRouter.get("/notifications", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: "desc" },
      take: 25,
    });
    res.json({ notifications });
  } catch (err) {
    console.error("Notifications error:", err);
    res.status(500).json({ error: "Failed to load notifications" });
  }
});

usersRouter.post("/notifications/read", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.userId, read: false },
      data: { read: true },
    });
    res.json({ ok: true });
  } catch (err) {
    console.error("Mark notifications read error:", err);
    res.status(500).json({ error: "Failed to update notifications" });
  }
});

usersRouter.post("/block", requireAuth, async (req: AuthenticatedRequest, res) => {
  const { blockedUserId } = req.body as { blockedUserId?: string };
  if (!blockedUserId || blockedUserId === req.userId) {
    res.status(400).json({ error: "Invalid user to block" });
    return;
  }

  try {
    await prisma.userBlock.upsert({
      where: {
        blockerId_blockedId: {
          blockerId: req.userId!,
          blockedId: blockedUserId,
        },
      },
      update: {},
      create: {
        blockerId: req.userId!,
        blockedId: blockedUserId,
      },
    });
    res.json({ ok: true });
  } catch (err) {
    console.error("Block user error:", err);
    res.status(500).json({ error: "Failed to block user" });
  }
});

usersRouter.post("/report", requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = ReportUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid report" });
    return;
  }

  try {
    const report = await prisma.userReport.create({
      data: {
        reporterId: req.userId!,
        reportedUserId: parsed.data.reportedUserId,
        matchId: parsed.data.matchId,
        reason: parsed.data.reason,
        details: parsed.data.details,
      },
    });
    res.status(201).json({ reportId: report.id });
  } catch (err) {
    console.error("Report user error:", err);
    res.status(500).json({ error: "Failed to submit report" });
  }
});

usersRouter.get("/:username", async (req, res) => {
  try {
    const profile = await prisma.userProfile.findUnique({
      where: { username: req.params.username },
      include: {
        user: {
          select: {
            id: true,
            createdAt: true,
            achievements: {
              include: { achievement: true },
              orderBy: { unlockedAt: "desc" },
            },
            matchParticipations: {
              take: 15,
              orderBy: { joinedAt: "desc" },
              include: {
                match: {
                  include: {
                    result: true,
                    participants: {
                      include: {
                        user: {
                          select: {
                            profile: {
                              select: { username: true, country: true, avatarUrl: true },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!profile) {
      res.status(404).json({ error: "Player not found" });
      return;
    }

    res.json({ profile });
  } catch (err) {
    console.error("Get user profile error:", err);
    res.status(500).json({ error: "Failed to load player profile" });
  }
});
