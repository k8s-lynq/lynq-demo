import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const configSchema = z.object({
  port: z.coerce.number().default(3000),
  nodeEnv: z.enum(['development', 'production', 'test']).default('development'),

  // Database
  db: z.object({
    host: z.string(),
    port: z.coerce.number().default(3306),
    user: z.string(),
    password: z.string(),
    database: z.string(),
  }),

  // Limits
  availableCreationEnvCount: z.coerce.number().default(0),
  globalEnvLimits: z.coerce.number().default(0),
  envTtlMinutes: z.coerce.number().default(30),
  enableExitIntercept: z.coerce.boolean().default(false),
  statusPollIntervalMs: z.coerce.number().default(5000),

  // Domain health check
  domainCheckIntervalMs: z.coerce.number().default(10000),
  domainCheckMaxRetries: z.coerce.number().default(30),
  domainCheckTimeoutMs: z.coerce.number().default(5000),

  // Demo domain
  demoHost: z.string().default('.demo.lynq.sh'),

  // CORS
  corsOrigin: z.string().default('http://localhost:5173'),
});

const rawConfig = {
  port: process.env.PORT,
  nodeEnv: process.env.NODE_ENV,

  db: {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  },

  availableCreationEnvCount: process.env.AVAILABLE_CREATION_ENV_COUNT,
  globalEnvLimits: process.env.GLOBAL_ENV_LIMITS,
  envTtlMinutes: process.env.ENV_TTL_MINUTES,
  enableExitIntercept: process.env.ENABLE_EXIT_INTERCEPT,
  statusPollIntervalMs: process.env.STATUS_POLL_INTERVAL_MS,

  domainCheckIntervalMs: process.env.DOMAIN_CHECK_INTERVAL_MS,
  domainCheckMaxRetries: process.env.DOMAIN_CHECK_MAX_RETRIES,
  domainCheckTimeoutMs: process.env.DOMAIN_CHECK_TIMEOUT_MS,

  demoHost: process.env.DEMO_HOST,

  corsOrigin: process.env.CORS_ORIGIN,
};

export const config = configSchema.parse(rawConfig);
