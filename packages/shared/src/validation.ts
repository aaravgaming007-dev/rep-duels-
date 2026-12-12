import { z } from "zod";

export const RegisterSchema = z.object({
  email: z.string().email("Invalid email address").max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password too long"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(24, "Username must be at most 24 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Username may only contain letters, numbers, and underscores"),
  country: z.string().length(2, "Use 2-letter ISO country code").toUpperCase().default("US"),
});

export const LoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const UpdateProfileSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/)
    .optional(),
  country: z.string().length(2).toUpperCase().optional(),
  bio: z.string().max(240).optional(),
  avatarUrl: z.string().max(500000).nullable().optional(),
});

export const UpdateSettingsSchema = z.object({
  soundEnabled: z.boolean().optional(),
  notificationsEnabled: z.boolean().optional(),
  publicProfile: z.boolean().optional(),
  preferredDuration: z.number().int().min(30).max(180).optional(),
  theme: z.enum(["dark-crimson", "obsidian"]).optional(),
});

export const RepSubmissionSchema = z.object({
  matchId: z.string().min(1),
  repNumber: z.number().int().positive(),
  timestampMs: z.number().positive(),
  durationMs: z.number().min(300).max(15000),
  minElbowAngle: z.number().min(20).max(140),
  maxElbowAngle: z.number().min(120).max(185),
  avgVisibility: z.number().min(0).max(1),
  alignmentScore: z.number().min(0).max(1),
  stateSequence: z.array(
    z.enum(["UP_POSITION", "DESCENDING", "BOTTOM_POSITION", "ASCENDING", "REP_COMPLETED"])
  ),
});

export const ReportUserSchema = z.object({
  reportedUserId: z.string().min(1),
  matchId: z.string().optional(),
  reason: z.enum(["CHEATING", "ABUSE", "INAPPROPRIATE_VIDEO", "OTHER"]),
  details: z.string().max(500).optional(),
});
