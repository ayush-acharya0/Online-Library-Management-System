import dotenv from "dotenv";
import { z } from "zod";

const envFile = process.env.NODE_ENV === "test" ? ".env.test" : ".env";
dotenv.config({ path: envFile });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  CLIENT_ORIGIN: z.string().url("CLIENT_ORIGIN must be a valid URL"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  SESSION_TTL_HOURS: z.coerce.number().int().positive().default(8),
  COOKIE_NAME: z.string().min(1).default("lms_session"),
  FINE_PER_DAY: z.coerce.number().nonnegative().default(5),
  LOAN_PERIOD_DAYS: z.coerce.number().int().positive().default(14),
  MAX_ACTIVE_LOANS: z.coerce.number().int().positive().default(3),
  APP_TIMEZONE: z.string().min(1).default("Asia/Kathmandu"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join(", ");
  throw new Error(`Invalid environment configuration: ${details}`);
}

const raw = parsed.data;

export const env = Object.freeze({
  ...raw,
  isProduction: raw.NODE_ENV === "production",
  isTest: raw.NODE_ENV === "test",
  sessionTtlMs: raw.SESSION_TTL_HOURS * 60 * 60 * 1000,
  cookieSecure: raw.NODE_ENV === "production",
});
