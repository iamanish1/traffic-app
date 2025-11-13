import { config as loadEnv } from "dotenv";
import path from "node:path";

import { z } from "zod";

const envFile = process.env.NODE_ENV === "test" ? ".env.test" : ".env";

loadEnv({
  path: path.resolve(process.cwd(), envFile),
});

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1).default("mongodb://127.0.0.1:27017/intelliflow"),
  JWT_SECRET: z.string().min(8).default("intelliflow_dev_secret"),
  JWT_EXPIRY: z.string().default("1d"),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  SOCKET_PATH: z.string().default("/socket.io"),
  LOG_LEVEL: z.string().default("info"),
  AI_ENGINE_REFRESH_INTERVAL_MS: z
    .string()
    .optional()
    .transform((val) => (val ? Number(val) : 5000)),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error("❌ Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  throw new Error("Environment validation failed");
}

const {
  NODE_ENV,
  PORT,
  MONGODB_URI,
  JWT_SECRET,
  JWT_EXPIRY,
  CLIENT_URL,
  SOCKET_PATH,
  LOG_LEVEL,
  AI_ENGINE_REFRESH_INTERVAL_MS,
} = parsed.data;

export const appConfig = {
  env: NODE_ENV,
  isProduction: NODE_ENV === "production",
  port: PORT,
  mongoUri: MONGODB_URI,
  jwt: {
    secret: JWT_SECRET,
    expiry: JWT_EXPIRY,
  },
  clientUrl: CLIENT_URL,
  socketPath: SOCKET_PATH,
  logLevel: LOG_LEVEL,
  ai: {
    refreshIntervalMs: AI_ENGINE_REFRESH_INTERVAL_MS ?? 5000,
  },
} as const;

export type AppConfig = typeof appConfig;

