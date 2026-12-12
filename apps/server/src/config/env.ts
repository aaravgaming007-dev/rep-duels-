import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
dotenv.config();

export const env = {
  PORT: Number(process.env.PORT ?? 4000),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? "http://localhost:3000",
  JWT_SECRET: process.env.JWT_SECRET ?? "repduel-dev-secret-change-in-production",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "7d",
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ?? "",
};

if (env.NODE_ENV === "production" && env.JWT_SECRET.includes("dev-secret")) {
  throw new Error("JWT_SECRET must be set to a strong secret in production.");
}
