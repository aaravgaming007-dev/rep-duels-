import { Router } from "express";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { LoginSchema, RegisterSchema } from "@repduel/shared";
import { prisma } from "../lib/prisma";
import { signToken } from "../lib/jwt";
import { env } from "../config/env";
import { AuthenticatedRequest, requireAuth } from "../middleware/auth";

export const authRouter = Router();

const googleClient = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;

authRouter.post("/register", async (req, res) => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }

  const { email, password, username, country } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  try {
    const existingEmail = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingEmail) {
      res.status(409).json({ error: "An account with this email already exists" });
      return;
    }

    const existingUsername = await prisma.userProfile.findUnique({ where: { username } });
    if (existingUsername) {
      res.status(409).json({ error: "Username is already taken" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        provider: "EMAIL",
        profile: {
          create: {
            username,
            country,
          },
        },
        settings: {
          create: {},
        },
      },
      include: {
        profile: true,
        settings: true,
      },
    });

    const token = signToken({ userId: user.id, email: user.email });
    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        profile: user.profile,
        settings: user.settings,
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Failed to create account" });
  }
});

authRouter.post("/login", async (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid credentials" });
    return;
  }

  const normalizedEmail = parsed.data.email.toLowerCase().trim();

  try {
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { profile: true, settings: true },
    });

    if (!user || !user.passwordHash) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const validPassword = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!validPassword) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const token = signToken({ userId: user.id, email: user.email });
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        profile: user.profile,
        settings: user.settings,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Failed to authenticate" });
  }
});

authRouter.post("/google", async (req, res) => {
  if (!googleClient || !env.GOOGLE_CLIENT_ID) {
    res.status(501).json({ error: "Google authentication is not configured on this server" });
    return;
  }

  const { idToken } = req.body as { idToken?: string };
  if (!idToken) {
    res.status(400).json({ error: "Missing Google idToken" });
    return;
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.sub) {
      res.status(401).json({ error: "Invalid Google token" });
      return;
    }

    const normalizedEmail = payload.email.toLowerCase();
    let user = await prisma.user.findFirst({
      where: { OR: [{ googleId: payload.sub }, { email: normalizedEmail }] },
      include: { profile: true, settings: true },
    });

    if (!user) {
      const baseUsername = (payload.name ?? normalizedEmail.split("@")[0])
        .replace(/[^a-zA-Z0-9_]/g, "")
        .slice(0, 18) || "duelist";
      const suffix = Math.floor(1000 + Math.random() * 9000);
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          googleId: payload.sub,
          provider: "GOOGLE",
          profile: {
            create: {
              username: `${baseUsername}_${suffix}`,
              avatarUrl: payload.picture ?? null,
              country: "US",
            },
          },
          settings: { create: {} },
        },
        include: { profile: true, settings: true },
      });
    }

    const token = signToken({ userId: user.id, email: user.email });
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        profile: user.profile,
        settings: user.settings,
      },
    });
  } catch (err) {
    console.error("Google auth error:", err);
    res.status(401).json({ error: "Google authentication failed" });
  }
});

authRouter.get("/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        profile: true,
        settings: true,
      },
    });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        profile: user.profile,
        settings: user.settings,
      },
    });
  } catch (err) {
    console.error("Me error:", err);
    res.status(500).json({ error: "Failed to load user" });
  }
});
