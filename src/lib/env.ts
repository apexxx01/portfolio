import { z } from "zod";

const booleanFlag = z
  .enum(["true", "false", "1", "0", ""])
  .optional()
  .transform((val) => val === "true" || val === "1");

const optionalUrl = z
  .string()
  .optional()
  .transform((val) => (val && val.trim().length > 0 ? val.trim() : undefined))
  .pipe(z.string().url().optional());

const optionalEmail = z
  .string()
  .optional()
  .transform((val) => (val && val.trim().length > 0 ? val.trim() : undefined))
  .pipe(z.string().email().optional());

const optionalString = z
  .string()
  .optional()
  .transform((val) => (val && val.trim().length > 0 ? val.trim() : undefined));

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_SITE_URL: z.string().url(),
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required")
    .refine(
      (val) => val.startsWith("postgres://") || val.startsWith("postgresql://"),
      "DATABASE_URL must be a valid PostgreSQL connection string",
    ),

  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  IP_HASH_SECRET: z.string().min(32, "IP_HASH_SECRET must be at least 32 characters"),
  CRON_SECRET: z.string().min(16, "CRON_SECRET must be at least 16 characters"),
  GITHUB_WEBHOOK_SECRET: z
    .string()
    .min(16, "GITHUB_WEBHOOK_SECRET must be at least 16 characters"),

  GITHUB_OAUTH_CLIENT_ID: optionalString,
  GITHUB_OAUTH_CLIENT_SECRET: optionalString,
  ADMIN_GITHUB_LOGIN: z.string().min(1).default("apexxx01"),

  GITHUB_READONLY_TOKEN: optionalString,
  DEVTO_USERNAME: z.string().min(1).default("apexdoesstuff"),

  RESEND_API_KEY: optionalString,
  RESEND_FROM_EMAIL: optionalEmail,
  CONTACT_RECIPIENT_EMAIL: optionalEmail,

  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalString,
  TURNSTILE_SECRET_KEY: optionalString,

  UPSTASH_REDIS_REST_URL: optionalUrl,
  UPSTASH_REDIS_REST_TOKEN: optionalString,

  ENABLE_WEBMENTIONS: booleanFlag,
  ENABLE_VIEWS_BEACON: booleanFlag,
  ENABLE_ETAG_API: booleanFlag,
  ENABLE_LLMS_TXT: booleanFlag,
});

export type AppEnv = z.infer<typeof envSchema>;

const BUILD_FALLBACK_ENV: AppEnv = {
  NODE_ENV: "development",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  DATABASE_URL: "postgresql://localhost:5432/portfolio",
  SESSION_SECRET: "build-only-placeholder-session-secret-32chars",
  IP_HASH_SECRET: "build-only-placeholder-ip-hash-secret-32chars",
  CRON_SECRET: "build-only-placeholder-cron-secret",
  GITHUB_WEBHOOK_SECRET: "build-only-placeholder-webhook-secret",
  GITHUB_OAUTH_CLIENT_ID: undefined,
  GITHUB_OAUTH_CLIENT_SECRET: undefined,
  ADMIN_GITHUB_LOGIN: "apexxx01",
  GITHUB_READONLY_TOKEN: undefined,
  DEVTO_USERNAME: "apexdoesstuff",
  RESEND_API_KEY: undefined,
  RESEND_FROM_EMAIL: undefined,
  CONTACT_RECIPIENT_EMAIL: undefined,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: undefined,
  TURNSTILE_SECRET_KEY: undefined,
  UPSTASH_REDIS_REST_URL: undefined,
  UPSTASH_REDIS_REST_TOKEN: undefined,
  ENABLE_WEBMENTIONS: false,
  ENABLE_VIEWS_BEACON: false,
  ENABLE_ETAG_API: false,
  ENABLE_LLMS_TXT: false,
};

let cachedEnv: AppEnv | null = null;

export function parseEnv(raw: Record<string, string | undefined>): AppEnv {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "ENV"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return result.data;
}

export function validateEnv(): AppEnv {
  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return BUILD_FALLBACK_ENV;
  }
  cachedEnv = parseEnv(process.env);
  return cachedEnv;
}

export function getEnv(): AppEnv {
  if (cachedEnv) {
    return cachedEnv;
  }
  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return {
      ...BUILD_FALLBACK_ENV,
      ENABLE_WEBMENTIONS: process.env.ENABLE_WEBMENTIONS === "true",
      ENABLE_VIEWS_BEACON: process.env.ENABLE_VIEWS_BEACON === "true",
      ENABLE_ETAG_API: process.env.ENABLE_ETAG_API === "true",
      ENABLE_LLMS_TXT: process.env.ENABLE_LLMS_TXT === "true",
    };
  }
  return validateEnv();
}

export function resetEnvCache(): void {
  cachedEnv = null;
}
