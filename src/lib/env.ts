import { z } from "zod";

/**
 * Environment schema. All values are optional so the app builds and runs
 * without credentials; features check their own config before activating and
 * fail with clear errors rather than simulating success.
 */
const optionalNonEmpty = z.string().min(1).optional();
const boolFlag = z
  .enum(["true", "false"])
  .optional()
  .transform((v) => v === "true");
const optionalUrl = z.url().optional();

const envSchema = z.object({
  // Site
  NEXT_PUBLIC_SITE_URL: optionalUrl,

  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalNonEmpty,
  SUPABASE_SERVICE_ROLE_KEY: optionalNonEmpty,

  // AI providers (SPEC-09)
  AI_PROVIDER: z.enum(["gemini", "openai", "anthropic"]).optional(),
  GEMINI_API_KEY: optionalNonEmpty,
  GEMINI_MODEL: optionalNonEmpty,
  AI_ENABLED: boolFlag,
  AI_MONTHLY_BUDGET_USD: z.coerce.number().nonnegative().optional(),
  // SPEC-05A: paid image generation stays OFF unless explicitly enabled AND
  // the provider row + monthly budget are configured in the database.
  IMAGE_GENERATION_ENABLED: boolFlag,

  // Background jobs (SPEC-18)
  CRON_SECRET: optionalNonEmpty,
  WORKER_ENABLED: boolFlag,

  // Email (SPEC-18+)
  RESEND_API_KEY: optionalNonEmpty,
  EMAIL_FROM: optionalNonEmpty,

  // Analytics (SPEC-17+)
  NEXT_PUBLIC_GA_MEASUREMENT_ID: optionalNonEmpty,
  NEXT_PUBLIC_GOOGLE_ADS_ID: optionalNonEmpty,
  NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL: optionalNonEmpty,

  // Direct store — CJ Dropshipping fulfillment
  CJ_API_KEY: optionalNonEmpty,
  CJ_API_BASE: optionalUrl,
  STORE_CURRENCY: z.string().length(3).optional(),
  STORE_MARKUP: z.coerce.number().positive().optional(),
  STORE_FLAT_SHIPPING_CENTS: z.coerce.number().int().nonnegative().optional(),

  // Direct store — Stripe Checkout (activated at launch)
  STRIPE_SECRET_KEY: optionalNonEmpty,
  STRIPE_WEBHOOK_SECRET: optionalNonEmpty,
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: optionalNonEmpty,

  // Feature flags — disabled until the feature ships
  ENABLE_AFFILIATE_MONETIZATION: boolFlag,
  ENABLE_DROPSHIPPING: boolFlag,
  ENABLE_CHECKOUT: boolFlag,
  ENABLE_CUSTOMER_ACCOUNTS: boolFlag,
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

/**
 * Raw env for validation. In the browser `process.env` is an empty object —
 * only individually-referenced `process.env.NEXT_PUBLIC_*` expressions are
 * inlined at build time — so read those keys explicitly or every client-side
 * isSupabaseConfigured()/getEnv() call would see them as missing.
 */
function rawEnv(): Record<string, string | undefined> {
  if (typeof window === "undefined") return process.env;
  return {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_GA_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
    NEXT_PUBLIC_GOOGLE_ADS_ID: process.env.NEXT_PUBLIC_GOOGLE_ADS_ID,
    NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL:
      process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL,
  };
}

/** Validated environment. Throws a clear error listing every invalid var. */
export function getEnv(): Env {
  if (!cached) {
    const parsed = envSchema.safeParse(rawEnv());
    if (!parsed.success) {
      const issues = parsed.error.issues
        .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
        .join("; ");
      throw new Error(`Invalid environment configuration: ${issues}`);
    }
    cached = parsed.data;
  }
  return cached;
}

/** True only when both public Supabase vars are present. */
export function isSupabaseConfigured(): boolean {
  const env = getEnv();
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/**
 * Returns the service-role key or throws a clear configuration error.
 * Server-only — never call from client code.
 */
export function requireServiceRoleKey(): string {
  const env = getEnv();
  if (!env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not configured. Set it in your environment to use privileged server operations.",
    );
  }
  return env.SUPABASE_SERVICE_ROLE_KEY;
}
