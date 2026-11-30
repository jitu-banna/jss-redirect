import { z } from 'zod';

const httpsUrl = z
  .string()
  .min(1, { message: 'Required' })
  .refine((value) => {
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  }, { message: 'Must be a valid HTTPS URL' });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production'], {
    message: 'NODE_ENV must be one of: development, test, production',
  }),

  TURSO_DATABASE_URL: z.string().min(1, { message: 'Required' }),
  TURSO_AUTH_TOKEN: z.string().min(1, { message: 'Required' }),

  INTERNAL_API_KEY: z
    .string()
    .min(32, { message: 'Must be at least 32 characters' }),

  WHATSAPP_PHONE_NUMBER: z
    .string()
    .regex(/^\d{8,15}$/, { message: 'Must be 8-15 digits (country code + number, no spaces/+)' }),

  GITHUB_PROFILE_URL: httpsUrl,
  GITHUB_WORK_URL: httpsUrl,
  WEBSITE_URL: httpsUrl,

  PUBLIC_BASE_URL: httpsUrl,

  TRACKING_TOKEN_TTL_DAYS: z.coerce
    .number({ message: 'Must be a number' })
    .int({ message: 'Must be an integer' })
    .min(1, { message: 'Must be >= 1' })
    .max(3650, { message: 'Must be <= 3650' }),

  RATE_LIMIT_WINDOW_MS: z.coerce
    .number({ message: 'Must be a number' })
    .int({ message: 'Must be an integer' })
    .min(1000, { message: 'Must be >= 1000 (1 second)' })
    .max(3600000, { message: 'Must be <= 3600000 (1 hour)' }),

  RATE_LIMIT_MAX: z.coerce
    .number({ message: 'Must be a number' })
    .int({ message: 'Must be an integer' })
    .min(1, { message: 'Must be >= 1' })
    .max(10000, { message: 'Must be <= 10000' }),

  TELEGRAM_BOT_TOKEN: z.string().trim().optional(),
  TELEGRAM_CHAT_ID: z.string().trim().optional(),
});

export type AppConfig = z.infer<typeof envSchema>;

let cachedConfig: AppConfig | undefined;

export function getEnv(): AppConfig {
  if (cachedConfig) return cachedConfig;

  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => {
        const key = issue.path.join('.') || '(root)';
        return `  - ${key}: ${issue.message}`;
      })
      .join('\n');

    throw new Error(
      `❌ Invalid environment configuration — fix the following before starting:\n${issues}\n\n` +
      `Local: set these in .env.local (or .env for dev).\n` +
      `Vercel: Project → Settings → Environment Variables.\n` +
      `Required vars: ${Object.keys(envSchema.shape).join(', ')}`,
    );
  }

  cachedConfig = parsed.data;
  return cachedConfig;
}
