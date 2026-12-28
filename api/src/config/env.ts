import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z
    .string()
    .default("4000")
    .transform((val) => Number.parseInt(val, 10))
    .pipe(z.number().positive().max(65535)),
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required")
    .default("postgresql://addressguru:dev_only_change_me@127.0.0.1:5432/addressguru?schema=public"),
  DB_POOL_MAX: z
    .string()
    .default("20")
    .transform((val) => Number.parseInt(val, 10))
    .pipe(z.number().int().min(2).max(100)),
  CORS_ORIGIN: z.string().default("*"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),
  UPLOAD_DIR: z.string().default("uploads"),
  MAX_FILE_SIZE_BYTES: z
    .string()
    .default("5242880")
    .transform((val) => Number.parseInt(val, 10))
    .pipe(z.number().positive()),
  RATE_LIMIT_ENABLED: z
    .string()
    .default("true")
    .transform((val) => val === "true" || val === "1"),
  TRUST_PROXY: z
    .string()
    .default("false")
    .transform((val) => val === "true" || val === "1"),
  REDIS_URL: z.string().optional(),
  JWT_SECRET: z.string().default("addressguru_jwt_super_secret_key_2026_dev_fallback_min_32_chars!"),
  JWT_ACCESS_EXPIRES_IN: z
    .string()
    .default("3600")
    .transform((val) => Number.parseInt(val, 10))
    .pipe(z.number().positive()),
  JWT_REFRESH_EXPIRES_IN: z
    .string()
    .default("2592000") // 30 days
    .transform((val) => Number.parseInt(val, 10))
    .pipe(z.number().positive()),
  APP_BASE_URL: z.string().default("http://localhost:3000"),
  BACKEND_BASE_URL: z.string().default("http://localhost:4000"),
  GEMINI_API_KEY: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z
    .string()
    .default("587")
    .transform((val) => Number.parseInt(val, 10))
    .pipe(z.number().positive()),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().default("support@addressguru.in"),
  WHATSAPP_ENABLED: z
    .string()
    .default("false")
    .transform((val) => val === "true" || val === "1"),
  WHATSAPP_CLOUD_API_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
});

function loadEnv(): z.infer<typeof envSchema> {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const errorDetails = parsed.error.issues
      .map((issue) => ` - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    console.error(`[CONFIG ERROR] Invalid environment configuration:\n${errorDetails}`);
    process.exit(1);
  }

  return Object.freeze(parsed.data);
}

export const env = loadEnv();
export type Environment = z.infer<typeof envSchema>;
